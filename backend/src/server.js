require("dotenv/config");
const express = require("express");
const cors = require("cors");
const gameRoutes = require("./routes/game.routes");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(
    cors({
        origin: process.env.FRONTED_URL || "http://localhost:5173",
    })
);
app.use(express.json());

app.get("/health", (req, res)=>{
    res.json({ok: true});
});

app.use("/api", gameRoutes);

//.Middleware global de manejo de errores
app.use((err, req, res, next)=>{
    console.error(err);
    res.status(500).json({error: "Error interno del servidor"});
});

app.listen(PORT, () =>{
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});