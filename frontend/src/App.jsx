import { useState } from 'react'

function App() {
  const [response, setResponse] = useState('')

  const playCard = () => {

    const ws = new WebSocket("ws://localhost:8000/interrogate/session1/suspect1")
    ws.onopen = () => ws.send(JSON.stringify({ card_type: "ALIBI" }))
    ws.onmessage = (event) => setResponse(event.data)
  }

  return (
    <div>
      <h1>Eleanor Voss</h1>
      <button onClick={playCard}>Play ALIBI Card</button>
      <p>{response}</p>
    </div>
  )
}

export default App