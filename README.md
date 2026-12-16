# La Casa de Los Monstruos

Juego web de objetos ocultos (tipo *Buscando a Wally*) donde el jugador debe encontrar a **Freddie** y a **Lisa** en distintos escenarios temáticos de monstruos, con validación de coordenadas en el servidor, guardado de tiempos y tabla de récords.

## Escenarios incluidos

- **Ático de Drácula** (`atico-de-dracula.webp`)
- **Bolera Fantasmal** (`bolera-fantasmal.webp`)
- **Cocina de la Momia** (`cocina-de-la-momia.webp`)
- **Cuarto de Juego** (`cuarto-de-juego.webp`)
- **Laboratorio de Frankenstein** (`laboratorio-frankenstein.webp`)

## Stack tecnológico

- **Frontend:** React + Vite
- **Backend:** Node.js + Express
- **Base de datos y ORM:** PostgreSQL + Prisma (con *seed* de mapas y coordenadas calibradas)

## Estructura del proyecto

```text
casa-de-los-monstruos/
├── backend/       # API, rutas, controladores, Prisma schema y seed
├── frontend/      # Interfaz del juego, selector de mapas y tabla de tiempos
└── .gitignore
```

## Puesta en marcha en local

### 1. Clonar e instalar dependencias

```bash
git clone [https://github.com/brunodevoto87-arch/casa-de-los-monstruos.git](https://github.com/brunodevoto87-arch/casa-de-los-monstruos.git)
cd casa-de-los-monstruos
```

Instalá las dependencias en `backend/` y en `frontend/` según corresponda:

```bash
cd backend && npm install
cd ../frontend && npm install
```

### 2. Configurar variables de entorno y base de datos

Creá el archivo `.env` dentro de `backend/` con tu cadena de conexión a PostgreSQL (`DATABASE_URL`) y cualquier variable que use tu servidor. Luego aplicá migraciones y cargá los datos iniciales con Prisma:

```bash
cd backend
npx prisma migrate dev
npx prisma db seed
```

### 3. Ejecutar el proyecto

En una terminal, iniciá el backend:

```bash
cd backend
npm run dev
```

En otra terminal, iniciá el frontend:

```bash
cd frontend
npm run dev
```