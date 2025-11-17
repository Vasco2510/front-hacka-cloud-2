# 🎯 REFERENCIA RÁPIDA - Actualización de Estado

## El Flujo en 10 Segundos

```
Usuario selecciona estado
        ↓
handleStatusChange() valida
        ↓
IncidentService.updateIncidentStatus()
        ↓
Backend mapea y guarda en DynamoDB
        ↓
UI se actualiza
```

---

## Mapeo de Estados (CRÍTICO)

| Lo que ve el usuario | Lo que envía al backend |
|---|---|
| **Pendiente** | Pendiente |
| **En Atención** | En Proceso |
| **Finalizado** | Finalizado |

---

## Archivos Clave

| Archivo | Responsabilidad |
|---|---|
| `src/components/MyTasks.tsx` | UI, handleStatusChange, Select |
| `src/services/api.ts` | API, mapeo, validación |
| `src/types/incident.ts` | Tipos y helpers |

---

## Estados de UI

```tsx
// Esperando
<Select disabled={false}>
  <SelectValue />
</Select>

// Actualizando
<Select disabled={true}>
  <Loader2 className="animate-spin" />
  Actualizando...
</Select>

// Error
<div className="bg-red-50">
  ❌ {errorMessage}
</div>
```

---

## Estructura del Payload

```json
{
  "estado": "En Proceso",
  "nivelDeGravedad": "Baja"
}
```

---

## Response del Backend

```json
{
  "message": "Incidente actualizado",
  "incidente": {
    "id": "...",
    "estado": "En Proceso",
    "updatedAt": "2025-11-16T..."
  }
}
```

---

## Errores Comunes

| Error | Causa | Solución |
|---|---|---|
| "No hay sesión activa" | Token expirado | Redirigir a login |
| "Estado inválido" | Valor no permitido | Usar Select, no input libre |
| "Error de conexión" | Sin internet | Mostrar retry button |
| "ID del incidente inválido" | ID vacío | Validar antes de llamar |

---

## Checklist

- [x] Servicio API con mapeo
- [x] Validación en frontend
- [x] Feedback visual (spinner)
- [x] Manejo de errores
- [x] Autenticación (Bearer token)
- [x] Tipos TypeScript
- [x] Auto-limpieza de errores

---

## Próxima Llamada de Prueba

```bash
# 1. Abre MyTasks
# 2. Haz clic en Select de cualquier incidente
# 3. Selecciona nuevo estado
# 4. Debe mostrar spinner
# 5. Debe actualizar en DynamoDB
# 6. UI debe reflejar nuevo estado
```

