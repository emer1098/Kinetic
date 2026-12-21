# Sistema de Gestión Académica (EduControl)

Kinetic EduControl reúne el registro de asistencia por sesión y el ingreso de
notas por asignatura. El estudiante consulta ambos registros en su expediente.

## Flujo de trabajo

1. El administrador crea el curso en **Cursos** y lo asigna a un docente.
2. El estudiante abre **Matrícula**, elige un curso y confirma la inscripción
   para el periodo activo. El curso aparece en **Mis cursos matriculados** y
   en **Mi expediente**.
3. El docente abre el curso en **Asistencia**, elige la fecha y marca a los
   estudiantes matriculados. Confirma
   el resumen para guardar. En el historial puedes abrir una sesión anterior.
4. En **Calificaciones**, elige la asignatura y registra las notas de 0 a 20.
   Enter guarda y avanza, Tab recorre las celdas y Esc cancela la edición.
5. En **Reportes**, filtra las marcas por fechas o consulta el avance de notas
   por asignatura. Los CSV incluyen el curso y el periodo de matrícula. Para
   asistencia, usa el rango de fechas si necesitas delimitar las sesiones.

El periodo activo se define en `backend/src/cross_cutting/config/academic-period.js`. Los reportes
de notas muestran promedios parciales calculados con los pesos de las
evaluaciones que ya tienen nota.

Este proyecto implementa una **Arquitectura en N-Capas (N-Tier Architecture)** desacoplada, eliminando todo código quemado (hardcoding) y separando responsabilidades estrictas entre Presentación, Negocio, Acceso a Datos, Dominio e Infraestructura.

---

## 🏛️ Arquitectura en N-Capas (N-Tier)

El backend y el sistema están estructurados según el estándar de la ingeniería de software en capas independientes:

```text
sistema-de-gestion-academica/
│
├── frontend/                                # CAPA DE PRESENTACIÓN (CLIENTE)
│   ├── app/                                 # Vistas y Rutas (Next.js App Router)
│   ├── components/                          # Componentes modulares y reutilizables
│   │   ├── dashboard/                       # Navegación y módulos académicos
│   │   └── auth/                            # KineticLogin (inicio de sesión)
│   ├── services/                            # Cliente de consumo HTTP hacia la API (api.js)
│   ├── public/                              # Recursos estáticos (iconos, imágenes)
│   └── package.json                         # Dependencias exclusivas de interfaz
│
├── backend/                                 # SERVIDOR API REST
│   └── src/
│       ├── presentation/                    # 1. CAPA DE PRESENTACIÓN (API)
│       │   ├── controllers/                 # Controladores HTTP (Auth, User, Student, Teacher, Academic, Grade, StudentAttendance, Health)
│       │   └── routes/                      # Enrutamiento de endpoints (/api/auth, /api/students, etc.)
│       │
│       ├── business/                        # 2. CAPA DE NEGOCIO (LÓGICA Y REGLAS)
│       │   └── services/                    # Reglas de negocio (AuthService, UserService, StudentService, TeacherService, AcademicService, GradeService, StudentAttendanceService)
│       │
│       ├── data_access/                     # 3. CAPA DE ACCESO A DATOS (PERSISTENCIA)
│       │   └── repositories/                # Patrón Repositorio (BaseRepository + repositorios por entidad)
│       │
│       ├── domain/                          # 4. CAPA DE DOMINIO (MODELOS)
│       │   └── models/                      # Re-exporta los esquemas Mongoose desde database/models
│       │
│       ├── cross_cutting/                   # 5. CAPA TRANSVERSAL (INFRAESTRUCTURA)
│       │   ├── config/                      # Conexión a MongoDB (database.js) y configuración JWT (jwt.js)
│       │   ├── middlewares/                 # Autenticación JWT, verificación de roles, manejo global de errores
│       │   └── dtos/                        # Esquemas de validación Zod (Data Transfer Objects)
│       │
│       ├── app.js                           # Configuración del servidor Express
│       └── server.js                        # Punto de entrada / Bootstrap del backend
│
└── database/                                # RECURSOS DE BASE DE DATOS
    ├── connection.js                        # Helper de conexión (instancia única de Mongoose)
    ├── models/                              # Esquemas Mongoose (fuente única de verdad)
    └── seeds/                               # Scripts de inicialización de datos de prueba
```

---

## 📋 Responsabilidades de Cada Capa

| Capa | Ubicación | Responsabilidad |
| :--- | :--- | :--- |
| **Capa 1: Presentación** | `backend/src/presentation/` | Recibe las peticiones HTTP, extrae parámetros y delega inmediatamente a los servicios de negocio. |
| **Capa 2: Negocio** | `backend/src/business/` | Contiene las reglas del sistema (cálculo de notas ponderadas, regla de no duplicar asistencias en la misma fecha, validación de código único de alumno). |
| **Capa 3: Acceso a Datos** | `backend/src/data_access/` | Implementa el **Patrón Repositorio** (consultas directas a MongoDB). Desacopla la base de datos de la lógica de negocio. |
| **Capa 4: Dominio** | `backend/src/domain/` | Define el modelo de dominio re-exportando los esquemas Mongoose desde `database/models` (fuente única de verdad, sin duplicación). |
| **Capa 5: Transversal / Infraestructura** | `backend/src/cross_cutting/` | Servicios compartidos: seguridad JWT, control de acceso por roles (RBAC), validaciones con DTOs y manejo centralizado de excepciones. |

---

## 🚀 Ejecución del Proyecto

Desde la raíz del proyecto:

* **Iniciar Frontend:**
  ```bash
  npm run dev:frontend
  ```
  *(Disponible en `http://localhost:3000`)*

* **Iniciar Backend (API N-Capas):**
  ```bash
  npm run dev:backend
  ```
  *(Disponible en `http://localhost:4000`)*

* **Cargar datos de ejemplo en una base de pruebas:**
  ```bash
  npm run seed -- --demo
  ```
  La carga usa exclusivamente la base local `kinetic_demo`. Define
  `SEED_ADMIN_PASSWORD` y `SEED_DEFAULT_PASSWORD` en `backend/.env`
  para crear las cuentas de ejemplo en esa base.

## Estado de conexión

Kinetic avisa cuando el dispositivo pierde la conexión a internet, cuando el
backend deja de responder o cuando MongoDB se desconecta. El aviso aparece en
el inicio de sesión, la recuperación de contraseña y el panel abierto. La
comprobación se actualiza periódicamente y también desde **Comprobar conexión**.

## Verificación local

```bash
node verificar.js --build --sin-despliegue --sin-reporte
```

El modo local revisa el frontend React con Next.js App Router, la API, los
archivos de entorno y la documentación. Usa `--api` y `--origen` para probar
una API en ejecución. En rutas autenticadas, define `VERIFICAR_TOKEN` en el
entorno con el rol necesario. Por ejemplo, `--api
http://localhost:4000/api/students --origen http://localhost:3000` permite
comprobar lectura, CORS y el rechazo de un registro vacío.

El historial de Git se calcula para la carpeta de Kinetic. El modo
`--react-router-obligatorio` conserva la comprobación literal de
`react-router-dom` si la rúbrica del curso exige esa biblioteca.
