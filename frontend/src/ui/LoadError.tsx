/** the shop's data did not arrive, so there is nothing true to show */
export function LoadError() {
  return (
    <main className="load-error" role="alert">
      <span className="wordmark fade">Трибуна</span>
      <h1 className="fade">Данните не се заредиха</h1>
      <p className="fade">Няма връзка със сървъра. Провери интернета и опитай отново.</p>
      <button type="button" className="btn btn--primary fade" onClick={() => location.reload()}>Опитай пак</button>
    </main>
  )
}
