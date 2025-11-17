# 🔄 Flujo Completo: Actualización de Estado de Incidentes

## Visión General

Cuando el usuario cambia el estado de una tarea desde el frontend, se ejecuta un flujo de 4 pasos que actualiza el incidente en DynamoDB a través de la API Gateway de AWS.

---

## 📋 Los 4 Pasos del Flujo

### 1️⃣ FRONTEND: Usuario cambia estado en el Select

**Ubicación:** `src/components/MyTasks.tsx`

```tsx
<Select
  value={incident.status}
  onValueChange={(value: string) => handleStatusChange(incident.id, value)}
  disabled={updatingId === incident.id}
>
  <SelectTrigger className={`w-[180px]`}>
    {updatingId === incident.id ? (
      <div className="flex items-center gap-2">
        <Loader2 className="h-4 w-4 animate-spin" />
        <span>Actualizando...</span>
      </div>
    ) : (
      <SelectValue />
    )}
  </SelectTrigger>
  <SelectContent>
    <SelectItem value="Pendiente">Pendiente</SelectItem>
    <SelectItem value="En atencion">En Atención</SelectItem>
    <SelectItem value="Terminado">Finalizado</SelectItem>
  </SelectContent>
</Select>
```

**Qué sucede:**
- El usuario selecciona un nuevo estado
- Se dispara `onValueChange` con el valor seleccionado
- Se llama a `handleStatusChange(incidentId, value)`

---

### 2️⃣ FRONTEND: handleStatusChange ejecuta validaciones

**Ubicación:** `src/components/MyTasks.tsx` → `handleStatusChange`

```tsx
const handleStatusChange = async (
  incidentId: string,
  value: string
) => {
  // ✅ Validar que el valor sea un estado válido
  const validStatuses: IncidentStatus[] = ['Pendiente', 'En atencion', 'Terminado'];
  if (!validStatuses.includes(value as IncidentStatus)) {
    setErrorId(incidentId);
    setErrorMessage(`Estado inválido: ${value}`);
    setTimeout(() => setErrorId(null), 5000);
    return;
  }

  // ✅ Establecer estado de carga
  setUpdatingId(incidentId);
  setErrorId(null);
  setErrorMessage('');

  try {
    // ✅ Obtener el incidente actual para pasar la severidad
    const incident = incidents.find(i => i.id === incidentId);
    if (!incident) {
      throw new Error('Incidente no encontrado');
    }

    // ✅ Llamar al servicio de API
    const res = await IncidentService.updateIncidentStatus(
      incidentId,
      value as IncidentStatus,
      incident.severity
    );

    // ✅ Manejar respuesta
    if (res.success) {
      onUpdateStatus(incidentId, value as IncidentStatus);
    } else {
      setErrorId(incidentId);
      setErrorMessage(res.error || 'Error desconocido');
      setTimeout(() => setErrorId(null), 5000);
    }
  } catch (err) {
    setErrorId(incidentId);
    setErrorMessage('Error de conexión');
    setTimeout(() => setErrorId(null), 5000);
  } finally {
    setUpdatingId(null);
  }
};
```

**Validaciones:**
- ✅ El estado debe ser uno de: `Pendiente`, `En atencion`, `Terminado`
- ✅ El incidente debe existir en el estado local
- ✅ Control de estado de carga y errores

---

### 3️⃣ SERVICIO API: updateIncidentStatus mapea y llama el endpoint

**Ubicación:** `src/services/api.ts` → `IncidentService.updateIncidentStatus`

```typescript
static async updateIncidentStatus(
  id: string,
  newStatus: 'Pendiente' | 'En atencion' | 'Terminado',
  severity?: string
): Promise<{ success: boolean; data?: any; error?: string }> {
  // ✅ Validaciones
  if (!id || typeof id !== 'string' || id.trim() === '') {
    return { success: false, error: 'ID del incidente inválido' };
  }

  const validStatuses = ['Pendiente', 'En atencion', 'Terminado'];
  if (!validStatuses.includes(newStatus)) {
    return { success: false, error: `Estado inválido: ${newStatus}` };
  }

  // ✅ Obtener token de autenticación
  const token = TokenStorage.getToken();
  if (!token) {
    return { success: false, error: 'No hay sesión activa' };
  }

  // ✅ MAPEO: UI Status → Backend Status
  const statusMapping: Record<string, string> = {
    'Pendiente': 'Pendiente',      // UI → Backend
    'En atencion': 'En Proceso',   // UI → Backend
    'Terminado': 'Finalizado',     // UI → Backend
  };

  const backendStatus = statusMapping[newStatus];

  // ✅ Construir payload según especificación del backend
  const payload = {
    estado: backendStatus,                    // Estado mapeado
    ...(severity && { nivelDeGravedad: severity }),  // Severidad opcional
  };

  // ✅ Llamar endpoint de AWS
  const endpoint = `${API_BASE_URL_ESTADO_INCIDENTE}/incidentes/${id}/estado`;

  const response = await fetch(endpoint, {
    method: 'PUT',                            // Método: PUT
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify(payload),            // Payload JSON
  });

  const data: IncidentResponse | ErrorResponse = await response.json();

  // ✅ Manejar respuesta
  if (!response.ok) {
    const errorMessage = (data as ErrorResponse).message || 'Error al actualizar';
    console.error(`[updateIncidentStatus] HTTP ${response.status}:`, errorMessage);
    return { success: false, error: errorMessage };
  }

  return {
    success: true,
    data: (data as IncidentResponse).incidente,
  };
}
```

**Mapeo de Estados (CRÍTICO):**

| UI Status | Backend Status | Significado |
|-----------|---|---|
| `Pendiente` | `Pendiente` | Esperando atención |
| `En atencion` | `En Proceso` | En atención del equipo |
| `Terminado` | `Finalizado` | Resuelto |

---

### 4️⃣ BACKEND: API Gateway → Lambda → DynamoDB

**Flujo:**

```
PUT /incidentes/{id}/estado
Headers:
  - Authorization: Bearer {token}
  - Content-Type: application/json

Body:
{
  "estado": "En Proceso",              // ← Backend Status
  "nivelDeGravedad": "Baja"            // ← Severidad del incidente
}

Response 200 OK:
{
  "message": "Incidente actualizado",
  "incidente": {
    "id": "...",
    "estado": "En Proceso",
    "updatedAt": "2025-11-16T...",
    ...
  }
}
```

**Qué hace el backend:**
1. Valida el token JWT
2. Obtiene el incidente de DynamoDB
3. Actualiza el campo `estado` con el nuevo valor
4. Guarda los cambios en DynamoDB
5. Retorna el incidente actualizado

---

## 🔀 Mapeo de Estados: Función Auxiliar

**Ubicación:** `src/types/incident.ts`

```typescript
// Mapear Backend → UI (para mostrar)
export const mapBackendStatusToUI = (backend: string): IncidentStatus => {
  if (!backend) return 'Pendiente';
  const normalized = backend.toLowerCase();
  if (normalized === 'en proceso' || normalized === 'en_proceso') return 'En atencion';
  if (normalized === 'finalizado') return 'Terminado';
  if (normalized === 'pendiente') return 'Pendiente';
  return 'Pendiente';
};

// Mapear UI → Backend (para enviar)
export const mapUIStatusToBackend = (ui: IncidentStatus): string => {
  const mapping: Record<IncidentStatus, string> = {
    'Pendiente': 'Pendiente',
    'En atencion': 'En Proceso',
    'Terminado': 'Finalizado',
  };
  return mapping[ui];
};
```

---

## 🎨 Componentes Visuales de Estado

**Ubicación:** `src/components/MyTasks.tsx`

```tsx
// Colores por Estado
const getStatusColor = (status: string) => {
  switch (status) {
    case 'Pendiente':
      return 'bg-gray-100 text-gray-800 border-gray-300';
    case 'En atencion':
      return 'bg-blue-100 text-blue-800 border-blue-300';
    case 'Terminado':
      return 'bg-green-100 text-green-800 border-green-300';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-300';
  }
};

// Mostrar con Badge
<Badge className={getStatusColor(incident.status)}>
  {incident.status}
</Badge>
```

---

## ✅ Validaciones de Extremo a Extremo

### Frontend
- ✅ El estado debe ser válido
- ✅ El incidente debe existir
- ✅ Debe haber token de autenticación
- ✅ Mostrar feedback visual (loading, error)

### Servicio API
- ✅ ID del incidente no vacío
- ✅ Estado en la lista permitida
- ✅ Token válido
- ✅ Payload correcto según especificación

### Backend
- ✅ Token JWT válido
- ✅ Incidente existe en DynamoDB
- ✅ Estado permitido
- ✅ Permisos del usuario

---

## 🐛 Manejo de Errores

```tsx
// Errores Posibles y Manejo

1. "ID del incidente inválido"
   → Validación en frontend
   
2. "Estado inválido"
   → El usuario selecciona un valor no permitido
   
3. "No hay sesión activa"
   → Token expirado o no existe
   → Redirigir a login
   
4. "Error al actualizar estado del incidente"
   → Error en backend (DynamoDB, permisos, etc.)
   
5. "Error de conexión con el servidor"
   → No hay conexión a internet
   → Mostrar mensaje y permitir reintentar
```

---

## 📊 Estados de Carga y Errores en UI

```tsx
// Estado de Carga
{updatingId === incident.id ? (
  <div className="flex items-center gap-2">
    <Loader2 className="h-4 w-4 animate-spin" />
    <span>Actualizando...</span>
  </div>
) : (
  <SelectValue />
)}

// Mensaje de Error
{errorId === incident.id && errorMessage && (
  <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
    <p className="text-red-700 text-sm flex items-center gap-2">
      <AlertCircle className="h-4 w-4" />
      {errorMessage}
    </p>
  </div>
)}
```

---

## 🚀 Ejemplo Completo de Flujo

```
1. Usuario abre "Mis Tareas"
   ↓
2. Ve incidente con status = "Pendiente"
   ↓
3. Hace clic en Select y selecciona "En Atención"
   ↓
4. Se dispara: handleStatusChange(incidentId, "En atencion")
   ↓
5. handleStatusChange valida:
   - Estado válido? ✅
   - Incidente existe? ✅
   - Establece updatingId → Select muestra spinner
   ↓
6. Llamada a IncidentService.updateIncidentStatus():
   - Obtiene token ✅
   - Mapea "En atencion" → "En Proceso"
   - Construye payload: { estado: "En Proceso", nivelDeGravedad: "Baja" }
   - PUT a AWS endpoint
   ↓
7. Backend recibe:
   - Valida token ✅
   - Obtiene incidente de DynamoDB ✅
   - Actualiza estado: "En Proceso"
   - Guarda cambios en DynamoDB ✅
   - Retorna: { success: true, incidente: {...} }
   ↓
8. Frontend recibe respuesta exitosa:
   - errorId = null
   - updatingId = null
   - Llama onUpdateStatus(incidentId, "En atencion")
   ↓
9. Padre (App.tsx) actualiza el incident en estado
   ↓
10. UI se actualiza:
    - Select muestra "En Atención"
    - Badge cambia a color azul
    - Spinner desaparece
    - Sin mensaje de error
```

---

## 🔧 Estructura de Archivos Relevantes

```
src/
├── components/
│   └── MyTasks.tsx          ← handleStatusChange, Select UI
├── services/
│   └── api.ts               ← IncidentService.updateIncidentStatus
├── types/
│   └── incident.ts          ← IncidentStatus type, mappers
└── App.tsx                  ← onUpdateStatus callback
```

---

## 📝 Checklist de Implementación

- ✅ Servicio API con validaciones
- ✅ Mapeo de estados UI ↔ Backend
- ✅ Componente MyTasks con estados de carga
- ✅ Manejo de errores con mensajes específicos
- ✅ Feedback visual (spinner, colores, mensajes)
- ✅ Tipos TypeScript completos
- ✅ Comentarios de documentación
- ✅ Autenticación con Bearer token

---

## 🎯 Próximas Mejoras Opcionales

1. Agregar debounce para evitar múltiples clics rápidos
2. Agregar undo/redo de cambios
3. Registrar historial de cambios
4. Notificaciones en tiempo real (WebSocket) de cambios de otros usuarios
5. Auditoría de quién cambió el estado y cuándo

