# Módulo 01: Autenticación, Registro Multi-Rol y Perfiles
> [← Volver al Índice de Backend](./README.md) | [Siguiente: Módulo 02 — Servicios & Cotizador →](./02_MODULO_SERVICIOS_COTIZADOR.md)

---

## 🎯 1. Objetivo y Alcance
Gestionar el ciclo completo de identidad para los 4 roles del sistema (`cliente`, `tecnico`, `sucursal`, `admin`), garantizando la verificación obligatoria por correo Gmail (código OTP de 6 dígitos), la carga y almacenamiento de fotografías de documentos de identidad (DNI frontal y dorsal), la acreditación de títulos técnicos y la emisión de tokens JWT.

---

## 📱 Pantallas y Vistas Asociadas

| Plataforma | Archivo / Vista | Descripción |
| :--- | :--- | :--- |
| **Mobile** | `screens/auth/login_screen.dart` | Inicio de sesión con correo y contraseña. |
| **Mobile** | `screens/auth/register_client_screen.dart` | Registro cliente con subida de DNI frontal y reverso. |
| **Mobile** | `screens/auth/register_technician_screen.dart`| Registro técnico con selector de prestigio y certificado. |
| **Mobile** | `screens/auth/register_branch_screen.dart` | Registro de tienda con fachada y licencia municipal. |
| **Mobile** | `screens/auth/verify_code_screen.dart` | Ingreso de código OTP de 6 dígitos. |
| **Mobile** | `screens/client/profile_screen.dart` | Perfil, avatar y switch de modo oscuro. |
| **Web** | `presentation/views/auth/LoginView.tsx` | Login web multi-rol. |
| **Web** | `presentation/views/profile/ProfileView.tsx` | Ajustes de perfil en entorno de escritorio. |

---

## 🗄️ Tablas Involucradas

1. **`Usuario`**: Registra credenciales, rol, datos personales, URLs de fotos DNI, modo oscuro y geolocalización.
2. **`Cliente`**: Vínculo 1:1 con `Usuario` cuando `rol = 'cliente'`.
3. **`Tecnico`**: Registra prestigio académico, radio de cobertura y biografía empírica.
4. **`CertificadoTecnico`**: Registra el documento acreditativo para evaluación del Administrador.
5. **`Sucursal`**: Registra la tienda física externa en estado `PENDIENTE` de aprobación.
6. **`CodigoValidacion`**: Registra el código OTP de 6 dígitos con vigencia de 15 minutos.

---

## 📡 Contratos de API REST

### 1. `POST /api/auth/register/cliente`
- **Headers:** `Content-Type: multipart/form-data`
- **Body:**
  - `correo` (string, obligatorio)
  - `clave` (string, obligatorio, mín. 6 caracteres)
  - `nombre_completo` (string, obligatorio)
  - `f_nacimiento` (date YYYY-MM-DD, obligatorio, valida $>18$ años)
  - `telefono` (string, obligatorio)
  - `tipo_di` (enum: 'DNI', 'CE', 'PASAPORTE', 'RUC')
  - `documento_entidad` (string, obligatorio)
  - `foto_di_frontal` (file, obligatorio)
  - `foto_di_dorsal` (file, obligatorio)
- **Respuesta Exitosa (`201 Created`):**
```json
{
  "success": true,
  "data": {
    "usuario_id": 15,
    "correo": "cliente@gmail.com",
    "mensaje": "Cuenta creada. Se ha enviado un código de validación a su correo."
  }
}
```

---

### 2. `POST /api/auth/register/tecnico`
- **Headers:** `Content-Type: multipart/form-data`
- **Body:**
  - `correo`, `clave`, `nombre_completo`, `f_nacimiento`, `telefono`, `documento_entidad`
  - `nivel_prestigio_academico` ('ALTO_PRESTIGIO', 'OTRO_INSTITUTO', 'EMPIRICO_SIN_CERTIFICADO')
  - `explicacion_experiencia` (string, obligatorio si es empírico)
  - `radio_cobertura_km` (int, default 15)
  - `titulo_certificado` (string, opcional si tiene certificado)
  - `institucion_certificado` (string, ej. "SENATI", "CIBERTEC")
  - `archivo_certificado` (file PDF/JPG, opcional si tiene certificado)
- **Regla de Negocio:**
  - Si es `EMPIRICO_SIN_CERTIFICADO`, `explicacion_experiencia` debe tener $\ge 20$ caracteres.
  - El usuario queda con `estado_revision_admin = 'PENDIENTE'` hasta ser auditado en el panel Web del Administrador.

---

### 3. `POST /api/auth/verify-code`
- **Body (`application/json`):**
```json
{
  "correo": "cliente@gmail.com",
  "codigo": "748291"
}
```
- **Respuesta (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6...",
    "user": {
      "id": 15,
      "correo": "cliente@gmail.com",
      "rol": "cliente",
      "nombre_completo": "Alex Castillo",
      "es_verificado": true
    }
  }
}
```

---

### 4. `POST /api/auth/login`
- **Body (`application/json`):**
```json
{
  "correo": "tecnico@jyp.com",
  "clave": "Tecnico123!"
}
```
- **Respuesta (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6...",
    "user": {
      "id": 2,
      "correo": "tecnico@jyp.com",
      "rol": "tecnico",
      "nombre_completo": "Carlos Mendoza",
      "calificacion_promedio": 4.95,
      "modo_oscuro": false
    }
  }
}
```

---

### 5. `PUT /api/auth/dark-mode` (Requiere Token)
- **Body:** `{ "modo_oscuro": true }`
- **Efecto:** Actualiza `Usuario.modo_oscuro` para mantener persistencia entre dispositivos.

---

## ✅ Checklist de Implementación para el Desarrollador

- [ ] Configurar middleware de **Multer** para almacenar archivos en `public/uploads/identidad/` y `public/uploads/certificados/`.
- [ ] Implementar servicio de correo nodemailer para envío de códigos OTP de 6 dígitos.
- [ ] Validar fecha de nacimiento con librería `date-fns` o nativa asegurando edad $\ge 18$.
- [ ] Corregir nombres de columnas en `Usuario` (`foto_di_frontal_url` y `foto_di_dorsal_url`).
- [ ] Hashear contraseñas con `bcryptjs` (salt 10).
- [ ] Firmar JWT con `userId`, `rol` y tiempo de expiración de 7 días.

---

[← Volver al Índice](./README.md) | [Siguiente: Módulo 02 — Servicios & Cotizador →](./02_MODULO_SERVICIOS_COTIZADOR.md)
