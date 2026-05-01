# 🌱 Renova - Control de Hábitos con Gamificación

Una aplicación web moderna para el control de hábitos con enfoque en renovación personal y gamificación.

## Tecnologías

- **Backend:** Python, FastAPI, PostgreSQL, SQLAlchemy, JWT
- **Frontend:** Next.js 15, React 19, TailwindCSS, Zustand, React Query
- **Infraestructura:** Docker, Docker Compose

## Estructura del Proyecto

```
├── backend/
│   ├── app/
│   │   ├── core/          # Configuración y seguridad
│   │   ├── models/        # Modelos SQLAlchemy
│   │   ├── schemas/       # Schemas Pydantic
│   │   ├── routes/        # Endpoints de la API
│   │   ├── services/      # Lógica de negocio
│   │   ├── db/            # Configuración de base de datos
│   │   └── main.py        # Punto de entrada
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── app/           # Next.js App Router
│   │   ├── components/    # Componentes React
│   │   ├── services/      # Llamadas a la API
│   │   ├── hooks/         # Custom hooks (Zustand)
│   │   └── styles/        # Estilos globales
│   ├── package.json
│   └── Dockerfile
└── docker-compose.yml
```

## Funcionalidades

- ✅ Registro e inicio sesión seguro con JWT
- ✅ CRUD completo de hábitos
- ✅ Pausar/reanudar hábitos
- ✅ Seguimiento diario con comentarios
- ✅ Vista semanal de hábitos
- ✅ Heatmap de actividad (estilo GitHub)
- ✅ Estadísticas de cumplimiento
- ✅ Sistema de XP y niveles
- ✅ Rachas (streaks)
- ✅ Logros desbloqueables

## Ejecutar Localmente con Docker

### Prerrequisitos

- Docker y Docker Compose instalados

### Pasos

1. **Clonar el repositorio**
   ```bash
   cd Habitos
   ```

2. **Iniciar los contenedores**
   ```bash
   docker compose up --build
   ```

3. **Acceder a la aplicación**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000
   - API Docs (Swagger): http://localhost:8000/docs

### Variables de Entorno

El archivo `backend/.env` ya está configurado con valores de desarrollo. Para producción, cambia:

- `JWT_SECRET_KEY`: Genera uno nuevo con `openssl rand -hex 32`
- `POSTGRES_PASSWORD`: Usa una contraseña segura

## Ejecutar sin Docker

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate  # o venv\Scripts\activate en Windows
pip install -r requirements.txt

# Configurar variables de entorno
cp .env.example .env
# Editar .env con tus valores

# Ejecutar
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend

```bash
cd frontend
npm install
cp .env.local.example .env.local
npm run dev
```

## API Endpoints

### Autenticación
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/v1/auth/register` | Registrar usuario |
| POST | `/api/v1/auth/login` | Iniciar sesión |
| POST | `/api/v1/auth/refresh` | Refrescar tokens |
| GET | `/api/v1/auth/me` | Obtener perfil |

### Hábitos
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/v1/habits` | Listar hábitos |
| POST | `/api/v1/habits` | Crear hábito |
| GET | `/api/v1/habits/{id}` | Obtener hábito |
| PATCH | `/api/v1/habits/{id}` | Actualizar hábito |
| DELETE | `/api/v1/habits/{id}` | Eliminar hábito |
| POST | `/api/v1/habits/{id}/toggle` | Pausar/Reanudar |

### Logs
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/v1/habits/{id}/logs` | Obtener logs |
| POST | `/api/v1/habits/{id}/logs` | Crear/actualizar log diario |
| PATCH | `/api/v1/habits/{id}/logs/{log_id}` | Editar log |
| DELETE | `/api/v1/habits/{id}/logs/{log_id}` | Eliminar log |

### Estadísticas
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/v1/stats` | Obtener estadísticas |
| GET | `/api/v1/stats/gamification` | Datos de gamificación |

## Gamificación

- **XP por completado:** +10 XP
- **XP por racha (cada 7 días):** +50 XP
- **Niveles:** Cada 100 XP sube un nivel
- **Rachas:** Se calculan desde hoy hacia atrás
- **Logros:** Se desbloquean al alcanzar hitos

## Seguridad

- Contraseñas hasheadas con bcrypt
- JWT con access y refresh tokens
- Validación de entradas con Pydantic
- CORS configurado
- Endpoints protegidos con autenticación
