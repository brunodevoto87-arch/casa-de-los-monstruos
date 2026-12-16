require("dotenv/config");
const { PrismaPg } = require("@prisma/adapter-pg");
const { PrismaClient } = require("@prisma/client");

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
    throw new Error("Falta la variable de entorno DATABASE_URL.");
}

const adapter = new PrismaPg({ connectionString: databaseUrl });
const prisma = new PrismaClient({ adapter });

const mapsData = [
    {
        slug: "cuarto-de-juego",
        name: "Cuarto de juegos de  los monstruos",
        imageUrl: "/maps/cuarto-de-juego.webp",
        characters:[
            {name: "Freddie", targetX: 0.193, targetY: 0.595, radius: 0.05},
            {name: "Lisa", targetX: 0.860, targetY: 0.311, radius: 0.05},
        ],
    },
    {
        slug: "atico-de-dracula",
        name: "Atico de Dracula",
        imageUrl: "/maps/atico-de-dracula.webp",
        characters: [
            {name: "Freddie", targetX: 0.410, targetY: 0.695, radius: 0.05},
            {name: "Lisa", targetX: 0.758, targetY: 0.301, radius: 0.05},
        ],
    },
    {
        slug: "laboratorio-frankestein",
        name: "laboratorio de Frankestein",
        imageUrl: "/maps/laboratorio-frankestein.webp",
        characters: [
            {name: "Freddie", targetX: 0.122, targetY: 0.658, radius: 0.05},
            {name: "Lisa", targetX: 0.857, targetY: 0.324, radius: 0.05},
        ],
    },
    {
        slug: "bolera-fantasmal",
        name: "Bolera-Fantasmal",
        imageUrl: "/maps/bolera-fantasmal.webp",
        characters:[
            {name: "Freddie", targetX: 0.172, targetY: 0.596, radius: 0.05},
            {name: "Lisa", targetX: 0.817, targetY: 0.339, radius: 0.05},
        ],
    },
    {
        slug: "cocina-de-la-momia",
        name: "Cocina de la momia",
        imageUrl: "/maps/cocina-de-la-momia.webp",
        characters: [
            {name: "Freddie", targetX: 0.142, targetY: 0.559, radius: 0.05},
            {name: "Lisa", targetX: 0.82, targetY: 0.31, radius: 0.06},
        ],
    },
];

async function main(){
    for (const mapItem of mapsData){
        const map = await prisma.map.upsert({
            where: {slug: mapItem.slug},
            update: {
                name: mapItem.name,
                imageUrl: mapItem.imageUrl,
            },
            create: {
                slug: mapItem.slug,
                name: mapItem.name,
                imageUrl: mapItem.imageUrl,
                characters:{
                    create: mapItem.characters,
                },
            },
        });

        for (const character of mapItem.characters){
            const updated = await prisma.character.updateMany({
                where: {
                    mapId: map.id,
                    name: character.name,
                },
                data: {
                    targetX: character.targetX,
                    targetY: character.targetY,
                    radius: character.radius,
                },
            });

            if (updated.count === 0){
                await prisma.character.create({
                    data: {
                        mapId: map.id,
                        ...character,
                    },
                });
            }
        }
    }
    console.log("Seed completado: 5 mapas y sus personajes cargados");
}
main()
    .catch((err)=>{
        console.error("Error en seed:", err.message || err);
        process.exit(1);
    })
    .finally(async () =>{
        await prisma.$disconnect()
    });