import { useEffect, useRef, useState } from "react";
import "./App.css";

const API_URL = "http://localhost:3000";
const MAP_SLUG = "atico-de-dracula";

export default function App() {
  const [mapData, setMapData] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [selection, setSelection] = useState(null);
  const [foundIds, setFoundIds] = useState([]);
  const [feedback, setFeedback] = useState("");
  const [completed, setCompleted] = useState(false);
  const boardRef = useRef(null);
  const [playerName, setPlayerName] = useState("");
  const [finishResult, setFinishResult] = useState(null);
  const [isSubmittingFinish, setIsSubmittingFinish] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [maps, setMaps] = useState([]);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (boardRef.current && !boardRef.current.contains(e.target)) {
        setSelection(null);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    async function initGame() {
      try {
        const mapsRes = await fetch(`${API_URL}/api/maps`);
        const maps = await mapsRes.json();
        if(Array.isArray(maps)){
          setMaps(maps);
        }
        const currentMap = maps.find((m) => m.slug === MAP_SLUG) || maps[0];
        setMapData(currentMap);

        if (!currentMap) return;

        const sessionRes = await fetch(`${API_URL}/api/sessions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mapSlug: currentMap.slug }),
        });
        const sessionData = await sessionRes.json();
        setSessionId(sessionData.sessionId ?? sessionData.id);
      } catch (err) {
        console.error(err);
        setFeedback("No se pudo conectar con el servidor.");
      }
    }

    initGame();
  }, []);

  function handleImageClick(e) {
    if (completed) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xRatio = (e.clientX - rect.left) / rect.width;
    const yRatio = (e.clientY - rect.top) / rect.height;

    console.log(`x: ${xRatio.toFixed(3)}, y: ${yRatio.toFixed(3)}`);
    setSelection({ xRatio, yRatio });
  }

  async function handleSelectCharacter(character) {
    if (!sessionId || !selection) return;

    const { xRatio, yRatio } = selection;
    setSelection(null);

    try {
      const res = await fetch(`${API_URL}/api/sessions/${sessionId}/validate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          characterId: character.id,
          x: xRatio,
          y: yRatio,
        }),
      });

      const data = await res.json();

      if (data.hit) {
        setFoundIds((prev) =>
          data.foundCharacterIds ?? (prev.includes(character.id) ? prev : [...prev, character.id])
        );
        setFeedback(`¡Encontraste a ${character.name}!`);
        if (data.completed) setCompleted(true);
      } else {
        setFeedback(`Ahí no está ${character.name}, seguí buscando.`);
      }
    } catch (err) {
      console.error(err);
      setFeedback("Error al validar la posición.");
    }
  }
  async function handleFinishGame(e){
    e.preventDefault();
    if(!sessionId || isSubmittingFinish) return;

    setIsSubmittingFinish(true);
    try{
      const res = await fetch(`${API_URL}/api/sessions/${sessionId}/finish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerName: playerName.trim() || "Jugador anonimo",
        }),
      });
      const data = await res.json();
      if(!res.ok){
        setFeedback(data.error || "No se pudo guardar la partida.");
        return;
      }
      setFinishResult(data);
      await fetchLeaderboard(mapData.slug);
    }
    catch(err){
      console.error(err);
      setFeedback("Error al finalizar la partida.");
    }
    finally{
      setIsSubmittingFinish(false);
    }
  }
  async function handlePlayAgain(){
    const currentSlug = mapData?.slug ?? MAP_SLUG;

    setSelection(null);
    setFoundIds([]);
    setFeedback("");
    setCompleted(false);
    setPlayerName("");
    setFinishResult(null);
    setLeaderboard([]);

    try{
      const sessionRes = await fetch(`${API_URL}/api/sessions`, {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({ mapSlug: currentSlug}),
      });

      const sessionData = await sessionRes.json();
      setSessionId(sessionData.sessionId ?? sessionData.id);
    }
    catch(err){
      console.error(err);
      setFeedback("No se puede iniciar una partida nueva");
    }
  }
  async function handleSelectMap(nextSlug){
    if(!nextSlug) return;
    
    const chosenMap = maps.find((m)=>m.slug === nextSlug);
    if (chosenMap){
      setMapData(chosenMap);
    }
    setSelection(null);
    setFoundIds([]);
    setFeedback("");
    setCompleted(false);
    setPlayerName("");
    setFinishResult(null);
    setLeaderboard([]);

    try{
      const sessionRes = await fetch(`${API_URL}/api/sessions`, {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({mapSlug: nextSlug}),
      });
      const sessionData = await sessionRes.json();
      setSessionId(sessionData.sessionId ?? sessionData.id);
    }
    catch(err){
      console.error(err);
      setFeedback("No se pudo cambiar de mapa.");
    }
  }

  async function fetchLeaderboard(slug){
    try{
      const res = await fetch(`${API_URL}/api/maps/${slug}/leaderboard`);
      if(!res.ok) {
        setFeedback("No se pudo cargar la tabla de posiciones.");
        return;
      }
      const data = await res.json();
      setLeaderboard(Array.isArray(data.scores) ? data.scores : []);
    }
    catch(err){
      console.error(err);
      setFeedback("Error al cargar la tabla de posiciones.");
    }
  }
  const characters = mapData?.characters ?? [];

  return (
    <main className="game-page">
      <header className="game-header">
        <h1 className="game-title">
          La Casa de Los Monstruos - {mapData?.name ?? "Atico de Dracula"}
        </h1>
        {maps.length > 0 && (
          <div className="map-selector">
            <label htmlFor="map-select">Elegi un mapa: </label>
            <select 
             id="map-select"
             value={mapData?.slug ?? MAP_SLUG}
             onChange={(e)=> handleSelectMap(e.target.value)}
             >
              {maps.map((map)=>(
                <option key={map.id ?? map.slug}
                value={map.slug}>
                  {map.name}
                </option>
              ))}
             </select>
          </div>
        )}
        <p>Hacé clic sobre la escena para abrir el cuadro de selección</p>
        {feedback && <p className="feedback-msg">{feedback}</p>}
      </header>

      <div className="board-wrapper" ref={boardRef}>
        <img
          src={mapData?.imageUrl ?? "/maps/atico-de-dracula.webp"}
          alt={mapData?.name ?? "Atico de Dracula"}
          className="map-image"
          onClick={handleImageClick}
        />

        {selection && (
          <div
            className="selection-anchor"
            style={{
              left: `${selection.xRatio * 100}%`,
              top: `${selection.yRatio * 100}%`,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="target-box" />
            <ul className="character-menu">
              {characters.map((char) => {
                const alreadyFound = foundIds.includes(char.id);
                return (
                  <li key={char.id}>
                    <button
                      type="button"
                      disabled={alreadyFound}
                      onClick={() => handleSelectCharacter(char)}
                    >
                      {char.name} {alreadyFound ? "✓" : ""}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
      {completed && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <h2>Felicitaciones Completaste el juego!</h2>
            {!finishResult ? (
              <form onSubmit={handleFinishGame}>
                <label htmlFor="player-name">Tu nombre:</label>
                <input 
                id="player-name"
                type="text"
                maxLength={30}
                placeholder="Escribi tu nombre"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                />
                <button type="submit" disabled={isSubmittingFinish}>
                  {isSubmittingFinish ? "Guardando..." : "Guardar partida"}
                </button>
              </form>
            ) : (
              <div>
              <p>
                Jugador: <strong>{finishResult.playerName ?? playerName}</strong>
              </p>
              {typeof finishResult.durationMs === "number" && (
                <p>
                  Tiempo: <strong>{(finishResult.durationMs / 1000).toFixed(2)} s</strong>
                </p>
              )}
              {leaderboard.length > 0 && (
                <div className="leaderboard-box">
                  <h3>Mejores tiempos</h3>
                  <button type="button" onClick={handlePlayAgain}>
                    Jugar de Nuevo
                  </button>
                  <ol>
                    {leaderboard.map((entry, idx) => (
                      <li key={entry.id ?? idx}>
                        <span>{entry.playerName}</span> -{" "}
                        <strong>{(entry.durationMs / 1000).toFixed(2)} s</strong>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}