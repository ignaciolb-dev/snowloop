import re,sys,datetime as dt
from playwright.sync_api import sync_playwright
B='http://localhost:3100'
errs=[]
def check(c,m):
    print(('OK  ' if c else 'FALLO ')+m)
    if not c: errs.append(m)
with sync_playwright() as p:
    br=p.chromium.launch(); ctx=br.new_context(viewport={'width':1280,'height':900}); pg=ctx.new_page()
    logs=[]; pg.on('console',lambda m: logs.append(m.text) if m.type=='error' else None); pg.on('pageerror',lambda e: logs.append(str(e)))
    def login(email):
        pg.goto(B+'/entrar'); pg.fill('input[name=email]',email); pg.fill('input[name=password]','demo1234567'); pg.click('button:has-text("Entrar")'); pg.wait_for_timeout(900)
    def logout():
        pg.click('button:has-text("Salir")'); pg.wait_for_timeout(900)
    def now():
        pg.goto(B+'/dev'); t=re.search(r'Ahora: (.+?) \(UTC\)',pg.inner_text('body')).group(1); return t
    def advance_to(target):
        pg.goto(B+'/dev'); t=re.search(r'Ahora: (\d+) (\w+),? (\d+):(\d+)',pg.inner_text('body'))
        # leer el reloj real desde la página: usamos la hora UTC del servidor
        import json,urllib.request
        pg.evaluate("()=>{}")
        cur=server_now()
        h=int((target-cur).total_seconds()//3600)+1
        assert h>0,(target,cur)
        pg.evaluate("""h=>{const b=document.querySelector('button[name=hours]'); b.value=h; b.click();}""",h); pg.wait_for_timeout(900)
    def server_now():
        pg.goto(B+'/dev'); txt=pg.inner_text('body'); m=re.search(r'Ahora: (\d+) (\w+)\.?,? (\d+):(\d+)',txt)
        mon={'ene':1,'feb':2,'mar':3,'abr':4,'may':5,'jun':6,'jul':7,'ago':8,'sept':9,'sep':9,'oct':10,'nov':11,'dic':12}
        d,mn,hh,mm=int(m.group(1)),mon[m.group(2).lower().rstrip('.')],int(m.group(3)),int(m.group(4))
        y=2026 if mn>=6 else 2027
        return dt.datetime(y,mn,d,hh,mm)
    pg.goto(B+'/dev'); pg.click('button:has-text("Borrar datos")'); pg.wait_for_timeout(900)
    # --- banner de cookies
    pg.goto(B+'/'); pg.wait_for_selector('.cookies')
    bt=pg.locator('.cookies .btn'); sizes=[bt.nth(i).bounding_box() for i in range(3)]
    check(abs(sizes[0]['height']-sizes[1]['height'])<1 and abs(sizes[0]['width']-sizes[1]['width'])<1,'Aceptar y Rechazar tienen el mismo tamaño')
    check(pg.evaluate("document.cookie").find('sl_')==-1,'no hay cookies antes de decidir')
    pg.click('.cookies button:has-text("Rechazar")'); check(pg.locator('.cookies').count()==0,'el aviso se cierra al decidir')
    # --- registro con validaciones
    pg.goto(B+'/registro'); pg.fill('input[name=name]','Ana'); pg.fill('input[name=surname]','Prueba'); pg.fill('input[name=email]','ana@prueba.es'); pg.fill('input[name=password]','clave-larga-123')
    check(not pg.is_checked('input[name=over18]') and not pg.is_checked('input[name=terms]') and not pg.is_checked('input[name=marketing]'),'ninguna casilla viene marcada')
    pg.click('button:has-text("Crear cuenta")'); check(pg.url.endswith('/registro'),'sin marcar las casillas obligatorias no se registra')
    pg.check('input[name=over18]'); pg.check('input[name=terms]'); pg.click('button:has-text("Crear cuenta")'); pg.wait_for_timeout(900)
    check('Cuenta creada' in pg.inner_text('body'),'registro correcto')
    # --- inicio y búsqueda como Diego
    login('diego@demo.es'); pg.goto(B+f'/?zone=&start=2027-01-15&end=2027-01-17&category=esquis')
    check(pg.locator('a.lcard').count()==1 and '63 €' in pg.inner_text('a.lcard'),'búsqueda por fechas: esquís a 63 € con gestión incluida')
    pg.click('a.lcard'); pg.wait_for_timeout(900)
    body=pg.inner_text('body'); check('Gastos de gestión' in body and '63 €' in body and 'Fianza' in body,'la ficha muestra desglose, total y fianza')
    pg.click('button:has-text("Enviar solicitud")'); pg.wait_for_timeout(900)
    check('E-21' in pg.inner_text('body'),'sin aceptar el aviso de fijaciones, no se envía (E-21)')
    pg.check('input[name=fitting]'); pg.click('button:has-text("Enviar solicitud")'); pg.wait_for_timeout(900)
    pg.wait_for_url('**/reservas/*',timeout=8000); check('Solicitud enviada' in pg.inner_text('body') and 'Solicitada' in pg.inner_text('body'),'solicitud enviada sin cargo')
    pg.wait_for_url('**/reservas/*',timeout=8000); burl=pg.url; bid=burl.rstrip('/').split('/')[-1].split('?')[0]
    # --- la propietaria acepta
    logout(); login('marta@demo.es'); pg.goto(B+'/reservas/'+bid); pg.click('button:has-text("Aceptar")'); pg.wait_for_timeout(900)
    check('Pendiente de pago' in pg.inner_text('body'),'propietaria acepta: pendiente de pago')
    pg.goto(B+'/anuncio/l5?start=2027-01-15&end=2027-01-17'); 
    check('Ret' in pg.inner_text('body'),'el calendario muestra los días retenidos con texto')
    # --- Diego paga
    logout(); login('diego@demo.es'); pg.goto(B+'/reservas/'+bid)
    pg.select_option('select[name=card]','tok_declined'); pg.check('input[name=terms]'); pg.click('button:has-text("Pagar 63 €")'); pg.wait_for_timeout(900)
    check('E-23' in pg.inner_text('body') and 'Pendiente de pago' in pg.inner_text('body'),'tarjeta rechazada: sigue pendiente (E-23)')
    pg.select_option('select[name=card]','tok_ok'); pg.check('input[name=terms]'); pg.click('button:has-text("Pagar 63 €")'); pg.wait_for_timeout(900)
    check('Confirmada' in pg.inner_text('body'),'pago correcto: reserva confirmada')
    # --- tiempo hasta 24 h antes
    advance_to(dt.datetime(2027,1,14,10,30)); pg.goto(B+'/reservas/'+bid)
    pg.click('button:has-text("Retener fianza")'); pg.wait_for_timeout(900); check('retenida' in pg.inner_text('body').lower(),'fianza retenida 24 h antes')
    logout(); login('marta@demo.es'); pg.goto(B+'/reservas/'+bid); pg.click('button:has-text("Confirmar entrega")'); pg.wait_for_timeout(900)
    check('En curso' in pg.inner_text('body'),'entrega confirmada: en curso')
    advance_to(dt.datetime(2027,1,17,18,0)); logout(); login('diego@demo.es'); pg.goto(B+'/reservas/'+bid)
    pg.click('button:has-text("Confirmar devolución")'); pg.wait_for_timeout(900); check('En revisión' in pg.inner_text('body'),'devolución: en revisión')
    logout(); login('marta@demo.es'); pg.goto(B+'/reservas/'+bid); pg.click('button:has-text("Confirmar recepción")'); pg.wait_for_timeout(900)
    check('Plazo de reclamación' in pg.inner_text('body'),'recepción: empieza la reclamación de 48 h')
    advance_to(dt.datetime(2027,1,19,20,0)); pg.goto(B+'/reservas/'+bid); pg.click('button:has-text("Cerrar y liquidar")'); pg.wait_for_timeout(900)
    t=pg.inner_text('body'); check('Finalizada' in t and 'liberada' in t.lower(),'cierre: finalizada y fianza liberada')
    check('Recibes el 100 % del alquiler: 60 €' in t,'la propietaria recibe 60 € (el 100 % del alquiler)')
    logout(); login('diego@demo.es'); pg.goto(B+'/reservas/'+bid); pg.click('button:has-text("Publicar valoración")'); pg.wait_for_timeout(900)
    check('Publicar valoración' not in pg.inner_text('body'),'valoración publicada una sola vez')
    # --- teclado y accesibilidad rápida
    pg.goto(B+'/'); pg.keyboard.press('Tab'); check(pg.evaluate("document.activeElement.tagName")=='A','el primer Tab llega a un enlace')
    sm=pg.evaluate("[...document.querySelectorAll('a,button,input,select')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.height<32)&&e.type!='checkbox'&&!e.closest('[style*=\"-9999\"]')}).map(e=>e.outerHTML.slice(0,60))")
    check(len(sm)==0,'controles con altura >= 32 px'+(' '+str(sm[:3]) if sm else ''))
    check(not [l for l in logs if 'hydrat' in l.lower() or 'error' in l.lower()][:1],'sin errores de consola: '+str(logs[:2]))
    br.close()
print('\nRESULTADO:', 'TODO OK' if not errs else f'{len(errs)} fallos')
sys.exit(1 if errs else 0)
