export default function Home() {
  return (
    <section>
      <h1>qweer.city</h1>
      <h2>qweer.city</h2>
      <h3>qweer.city</h3>
      <h4>qweer.city</h4>
      <h5>qweer.city</h5>
      <p>qweer.city</p>
      <div className="min-h-lvh flex flex-row flex-wrap justify-center items-center border-amber-100 border-2 rounded gap-4 ">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="h-60 w-60 border-2 border-amber-400 flex items-center justify-center rounded"
          >
            <span className="text-5xl font-medium">          <span className="logo-box text-5xl ">
              🌈
            </span> {i + 1}</span>
          </div>
        ))}
         <h1>qweer.city</h1>
      <h2>qweer.city</h2>
      <h3>qweer.city</h3>
      <h4>qweer.city</h4>
      <h5>qweer.city</h5>
      <p>qweer.city</p>
      </div>
    </section>

  );
}
