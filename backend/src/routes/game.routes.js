const express = require("express");
const prisma = require("../db/prisma");

const router = express.Router();

//1- Listar mapas y personajes objetivo
router.get("/maps", async (req, res, next)=>{
    try{
        const maps = await prisma.map.findMany({
            orderBy: {name: "asc"},
            select: {
                id: true,
                slug: true,
                name: true,
                imageUrl: true,
                characters: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
            },
        });
        res.json(maps);
    }
    catch (err){
        next(err);
    }
});

//2- Iniciar una sesion de juego
router.post("/sessions", async(req, res, next)=>{
    try{
        const {mapSlug} = req.body;
        if(!mapSlug){
            return res.status(400).json({error: "mapSlug es obligatorio."});
        }
        const map = await prisma.map.findUnique({
            where: {slug: mapSlug},
            include:{
                characters:{
                    select: {id: true, name: true},
                },
            },
        });
        if(!map){
            return res.status(404).json({ error: "Mapa no encontrado."});
        }
        const session = await prisma.gameSession.create({
            data:{
                mapId: map.id,
            },
        });

        res.status(201).json({
            sessionId: session.id,
            startedAt: session.startedAt,
            map: {
                id: map.id,
                slug: map.slug,
                name: map.name,
                imageUrl: map.imageUrl,
                characters: map.characters,
            },
        });
    }
    catch(err){
        next(err);
    }
});

//3. Validar clic en coordenadas  normalizadas (0 a 1)
router.post("/sessions/:sessionId/validate", async (req, res, next) =>{
    try{
        const {sessionId} = req.params;
        const {characterId, x, y} = req.body;

        if(
            typeof characterId !== "string" ||
            typeof x !== "number" ||
            typeof y !== "number" ||
            Number.isNaN(x) ||
            Number.isNaN(y)
        ){
            return res
            .status(400)
            .json({error: "Datos invalidos: se requiere characterId, x e y numericos"});
        }
        const session = await prisma.gameSession.findUnique({
            where: {id: sessionId},
            include: {
                map:{
                    include: {characters: true},
                },
            },
        });
        if(!session){
            return res.status(404).json({error: "Sesion no encontrada."});
        }
        if(session.finishedAt){
            return res.status(400).json({error: "Partida finalizada."});
        }
        const target = session.map.characters.find((c) => c.id === characterId);
        if(!target){
            return res.status(404).json({error: "Personaje no encontrado en este mapa."})
        }

        console.log("VALIDAR:", { x, y, targetX: target.targetX, targetY: target.targetY, radius: target.radius });

        const dx = x - target.targetX;
        const dy = y - target.targetY;
        const distance = Math.hypot(dx, dy);
        const hit = distance <= target.radius;

        let updatedFoundIds = session.foundCharacterIds;

        if (hit && !updatedFoundIds.includes(characterId)){
            updatedFoundIds = [...updatedFoundIds, characterId];
            await prisma.gameSession.update({
                where: {id: session.id},
                data: {foundCharacterIds: updatedFoundIds},
            });
        }

        const totalCharacters = session.map.characters.length;
        const completed = updatedFoundIds.length === totalCharacters;

        res.json({
            hit,
            characterId,
            foundCharacterIds: updatedFoundIds,
            completed,
        });
    }
    catch(err){
        next(err);
    }
});

//4. Finalizar partida y registrar tiempo.
router.post("/sessions/:sessionId/finish", async (req, res, next)=>{
    try{
        const {sessionId} = req.params;
        const rawName = typeof req.body.playerName === "string" ? req.body.playerName.trim() : "";
        const playerName = rawName.slice(0, 30) || "Anonimo";

        const session = await prisma.gameSession.findUnique({
            where: {id: sessionId},
            include:{
                map:{
                    include:{characters: true},
                },
            },
        });
        if(!session){
            return res.status(404).json({error: "Sesion no encontrada."});
        }
        if(session.finishedAt){
            return res.status(409).json({error: "Esta sesion ya fue registrada."});
        }
        const allIds = session.map.characters.map((c)=> c.id);
        const allFound = allIds.every((id) => session.foundCharacterIds.includes(id));

        if (!allFound){
            return res
            .status(400)
            .json({error: "Aun faltan personajes por encontrar antes de finalizar."});
        }

        const finishedAt = new Date();
        const durationMs = Math.max(0, finishedAt.getTime() - new Date(session.startedAt).getTime());

        const updated = await prisma.gameSession.update({
            where: {id: session.id},
            data: {
                finishedAt,
                durationMs,
                playerName,
            },
        });
        res.json({
            sessionId: updated.id,
            playerName: updated.playerName,
            durationMs: updated.durationMs,
            finishedAt: updated.finishedAt,
        });
    }
    catch(err){
        next(err);
    }
});

//5. Ranking por mapa
router.get("/maps/:slug/leaderboard", async (req, res, next)=>{
    try{
        const {slug} = req.params;

        const map = await prisma.map.findUnique({
            where: {slug},
            select: {id: true, name: true, slug: true},
        });
        if(!map){
            return res.status(404).json({error: "Mapa no encontrado."});
        }
        const scores = await prisma.gameSession.findMany({
            where: {
                mapId: map.id,
                finishedAt: { not: null},
                durationMs: { not: null},
            },
            orderBy: {durationMs: "asc"},
            take: 10,
            select:{
                id: true,
                playerName: true,
                durationMs: true,
                finishedAt: true,
            },
        });
        res.json({map, scores});
    }
    catch(err){
        next(err);
    }
});

module.exports = router;