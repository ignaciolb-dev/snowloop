export const metadata = { title: 'Información legal · Snowloop' };
export default function Page() {
  return (
    <div className="wrap narrow">
      <h1>Información legal</h1>
      <div className="alert warn">Borrador pendiente de revisión por un abogado. Antes de publicar hay que rellenar [RAZÓN SOCIAL], [NIF], [DOMICILIO], [CORREO DE CONTACTO], [CORREO DE PRIVACIDAD], [DATOS REGISTRALES] y [FECHA DE VERSIÓN].</div>
      <h2 id="aviso">1. Aviso legal</h2><p>Titular de Snowloop: [RAZÓN SOCIAL], NIF [NIF], domicilio en [DOMICILIO], inscrita en [DATOS REGISTRALES]. Contacto: [CORREO DE CONTACTO].</p>
      <h2 id="privacidad">2. Política de privacidad</h2>
      <p><strong>Responsable:</strong> [RAZÓN SOCIAL], [NIF], [DOMICILIO]. Privacidad: [CORREO DE PRIVACIDAD].</p>
      <p>Solo pedimos los datos necesarios: nombre, apellidos, correo, contraseña cifrada y mayoría de edad para crear tu cuenta; anuncios, fotos y zona de recogida para publicar; reservas, mensajes y fotos de entrega y devolución para gestionar el alquiler; y los datos de pago los recoge el proveedor de pagos. No vendemos tus datos.</p>
      <p>Cuenta: mientras esté activa. Reservas, pagos y facturas: 6 años. Chat, fotos y registros: 12 meses. Puedes acceder, rectificar, borrar, oponerte, limitar el tratamiento, llevarte tus datos y retirar el consentimiento escribiendo a [CORREO DE PRIVACIDAD]; respondemos en un mes. Puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es). Snowloop es solo para mayores de 18 años.</p>
      <h2 id="terminos">3. Términos del servicio</h2>
      <p>Snowloop pone en contacto a particulares para alquilar material de esquí y snowboard. El contrato de alquiler es entre propietario y arrendatario. Snowloop no es dueña del material, no lo revisa ni garantiza su estado.</p>
      <p><strong>Reservar y pagar.</strong> Envías una solicitud sin cargo, al menos 24 horas antes de la entrega, que es en mano. El propietario tiene 24 horas para responder y, si acepta, tienes 24 horas para pagar. Si faltan menos de 72 horas, el propietario tiene 10 horas para responder y tú 4 horas para pagar, la fianza se confirma al pagar y no hay cancelación gratuita. Pagas el alquiler y los gastos de gestión (2 %, mínimo 3 €). El total se muestra antes de pagar. Los pagos fuera de Snowloop no tienen protección ni reembolso.</p>
      <p><strong>Fianza.</strong> La fija el propietario dentro de un máximo. 24 horas antes de la entrega se retiene en tu tarjeta (alquileres de hasta 3 días) o se cobra y se reembolsa al cerrar (4 días o más). Si el propietario comunica una incidencia en las 48 horas posteriores a la devolución, podemos capturar la fianza completa mientras se resuelve. Se descuenta el coste acreditado con factura y se devuelve el resto. Sin factura en 21 días, se devuelve toda.</p>
      <p><strong>Retrasos.</strong> Cada día de retraso en la devolución se cobra en tu tarjeta al precio por día del anuncio. Pasadas 48 horas sin devolver el material, se abre una incidencia y se captura la fianza.</p>
      <p><strong>Valoraciones.</strong> Solo puede valorar quien ha completado una reserva. No compramos, redactamos ni modificamos valoraciones, ni las retiramos por ser negativas.</p>
      <h2 id="cancelaciones">4. Cancelaciones y devoluciones</h2>
      <table><tbody>
        <tr><th>Situación</th><th>Qué recibes</th></tr>
        <tr><td>Cancelas con 72 horas o más</td><td>Todo lo pagado</td></tr>
        <tr><td>Cancelas con menos de 72 horas</td><td>El 50 % del alquiler; el resto es para el propietario. No los gastos de gestión</td></tr>
        <tr><td>No te presentas</td><td>Nada: el alquiler es para el propietario y la gestión para Snowloop</td></tr>
        <tr><td>El propietario cancela o no se presenta</td><td>Todo lo pagado</td></tr>
      </tbody></table>
      <p>Los reembolsos vuelven al mismo medio de pago. Desistimiento: los alquileres para fechas concretas de ocio no tienen derecho de desistimiento de 14 días (art. 103 l del texto refundido de la Ley de Consumidores). Puedes cancelar según la tabla.</p>
      <h2 id="cookies">5. Cookies</h2>
      <p>Hoy solo usamos cookies técnicas, que no necesitan permiso: la sesión de usuario y tu elección de cookies. No cargamos analítica ni publicidad. Puedes cambiar tu elección borrando los datos del sitio en tu navegador.</p>
    </div>
  );
}
