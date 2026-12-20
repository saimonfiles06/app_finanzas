// Se muestra cuando faltan las variables de entorno de Supabase.
export default function ConfiguracionIncompleta({ faltan }) {
  return (
    <main className="auth">
      <section className="auth-card">
        <h1>Configuración incompleta</h1>
        <p>
          La aplicación no puede conectarse con el servidor porque faltan estas
          variables de entorno:
        </p>
        <ul>
          {faltan.map((nombre) => (
            <li key={nombre}>
              <code>{nombre}</code>
            </li>
          ))}
        </ul>
        <p>
          En local, defínelas en el archivo <code>.env</code>. En Vercel,
          añádelas en <em>Settings → Environment Variables</em> y vuelve a
          desplegar.
        </p>
      </section>
    </main>
  )
}