/**
 * EJEMPLOS PRÁCTICOS - Flujo de Actualización de Estado
 * 
 * Este archivo contiene ejemplos reales de cómo funciona
 * el flujo completo de actualización de estado de incidentes
 */

// ============================================================================
// EJEMPLO 1: Cambiar estado desde "Pendiente" a "En Atención"
// ============================================================================

/**
 * Paso 1: Usuario hace clic en Select y selecciona "En atencion"
 * 
 * UI Inicial:
 * ┌─────────────────────────────────────────────┐
 * │ Status: Pendiente [Select dropdown ▼]      │
 * └─────────────────────────────────────────────┘
 * 
 * Usuario selecciona: "En atencion"
 * 
 * Se dispara: handleStatusChange("incident-123", "En atencion")
 */

// Paso 2: Validación en handleStatusChange
const exampleValidation = {
  incidentId: "incident-123",
  selectedValue: "En atencion",
  
  validations: {
    isValidStatus: true, // ✅ "En atencion" está en validStatuses
    incidentExists: true, // ✅ Encontrado en incidents array
    hasToken: true,      // ✅ Token en localStorage
  },
  
  uiState: {
    updatingId: "incident-123", // Muestra spinner
    errorId: null,              // Sin errores
    errorMessage: ""            // Sin mensaje de error
  }
};

/*
 * UI durante actualización:
 * ┌─────────────────────────────────────────────┐
 * │ Status: Pendiente [🔄 Actualizando...]     │
 * └─────────────────────────────────────────────┘
 */

// Paso 3: Llamada a IncidentService.updateIncidentStatus
const apiCall = {
  method: "PUT",
  url: "https://qtnopzqirh.execute-api.us-east-1.amazonaws.com/incidentes/incident-123/estado",
  
  headers: {
    "Content-Type": "application/json",
    "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  },
  
  payload: {
    estado: "En Proceso",        // ← Mapeado de "En atencion"
    nivelDeGravedad: "Baja"      // ← Del incident.severity
  }
};

// Paso 4: Respuesta del backend (Éxito)
const successResponse = {
  status: 200,
  body: {
    message: "Incidente actualizado exitosamente",
    incidente: {
      id: "incident-123",
      estado: "En Proceso",
      nivelDeGravedad: "bajo",
      updatedAt: "2025-11-16T14:30:00Z",
      description: "Fuga de agua en pasillo...",
      location: "Edificio A, Piso 2"
    }
  }
};

// Paso 5: UI después de actualización exitosa
const uiAfterSuccess = {
  select: {
    value: "En atencion",
    display: "En Atención",
    disabled: false
  },
  badge: {
    text: "En atencion",
    backgroundColor: "bg-blue-100",
    textColor: "text-blue-800"
  },
  spinner: false,              // Desapareció
  errorMessage: null,          // Sin errores
  updatingId: null             // Limpio
};

/*
 * UI Final (Éxito):
 * ┌─────────────────────────────────────────────┐
 * │ Status: [En Atención ▼] (Azul)             │
 * │ "Fuga de agua en pasillo..."                 │
 * │ Ubicación: Edificio A, Piso 2              │
 * └─────────────────────────────────────────────┘
 */

// ============================================================================
// EJEMPLO 2: Error de conexión al intentar cambiar estado
// ============================================================================

/**
 * El usuario intenta cambiar de "Pendiente" a "Terminado"
 * pero hay un problema de conexión a internet
 */

// Paso 3: Llamada falla (TypeError: Failed to fetch)
const connectionErrorFlow = {
  intention: "Cambiar estado de Pendiente a Terminado",
  
  error: {
    type: "TypeError",
    message: "Failed to fetch",
    cause: "No internet connection"
  },
  
  catch_handler: {
    action: "Detecta TypeError",
    errorId: "incident-456",
    errorMessage: "No se pudo conectar al servidor. Verifica tu conexión a internet."
  }
};

// UI durante error
const uiWithError = {
  select: {
    value: "Pendiente",  // No cambió
    display: "Pendiente",
    disabled: false      // Permite reintentar
  },
  
  errorBox: {
    visible: true,
    backgroundColor: "bg-red-50",
    borderColor: "border-red-200",
    text: "No se pudo conectar al servidor. Verifica tu conexión a internet.",
    icon: "AlertCircle"
  },
  
  autoClean: "setTimeout 5 segundos"
};

/*
 * UI con Error:
 * ┌─────────────────────────────────────────────┐
 * │ Status: [Pendiente ▼]                       │
 * │ "Fuga de agua en pasillo..."                 │
 * │                                              │
 * │ ❌ No se pudo conectar al servidor...       │
 * │    (Desaparece en 5 segundos)               │
 * └─────────────────────────────────────────────┘
 */

// ============================================================================
// EJEMPLO 3: Estado inválido (validación frontend)
// ============================================================================

/**
 * Por alguna razón, el sistema recibe un estado no válido
 * (esto no debería pasar en producción, pero lo capturamos)
 */

const invalidStatusFlow = {
  selectedValue: "En reparacion",  // ❌ No válido
  
  validStatuses: [
    "Pendiente",     // ✅ Válido
    "En atencion",   // ✅ Válido
    "Terminado"      // ✅ Válido
  ],
  
  validation: {
    isValid: false,
    error: "Estado inválido: En reparacion. Debe ser uno de: Pendiente, En atencion, Terminado"
  },
  
  uiState: {
    updatingId: null,              // No intenta actualizar
    errorId: "incident-789",
    errorMessage: "Estado inválido: En reparacion..."
  }
};

// ============================================================================
// EJEMPLO 4: Token expirado
// ============================================================================

/**
 * El usuario estaba trabajando, pero su sesión expiró
 * Intenta cambiar estado pero no tiene token válido
 */

const expiredTokenFlow = {
  attempt: "Cambiar estado",
  
  tokenCheck: {
    hasToken: true,              // Tiene token en localStorage
    tokenValid: false,           // ❌ Pero es inválido/expirado
    validation: "Backend rechaza con 401 Unauthorized"
  },
  
  apiResponse: {
    status: 401,
    body: {
      message: "Token inválido o expirado",
      detail: "Por favor, inicia sesión nuevamente"
    }
  },
  
  frontendResponse: {
    success: false,
    error: "Token inválido o expirado. Por favor, inicia sesión nuevamente.",
    
    recommendedAction: "Redirigir a login page"
  }
};

// ============================================================================
// EJEMPLO 5: Mapeo de estados (función auxiliar)
// ============================================================================

/**
 * Cuando el backend retorna un estado, lo mapeamos para mostrar en UI
 */

const mappingExample = {
  scenario: "Backend retorna datos existentes",
  
  backendStatus: "En Proceso",
  uiDisplay: "En atencion",
  
  usingHelper: {
    function: "mapBackendStatusToUI('En Proceso')",
    returns: "En atencion"
  },
  
  reverseMapping: {
    function: "mapUIStatusToBackend('En atencion')",
    returns: "En Proceso"
  },
  
  allMappings: {
    backend_to_ui: {
      "Pendiente": "Pendiente",
      "En Proceso": "En atencion",
      "Finalizado": "Terminado"
    },
    ui_to_backend: {
      "Pendiente": "Pendiente",
      "En atencion": "En Proceso",
      "Terminado": "Finalizado"
    }
  }
};

// ============================================================================
// EJEMPLO 6: Completo - Traza de ejecución paso a paso
// ============================================================================

const completeTrace = {
  timestamp: "2025-11-16T14:30:00Z",
  
  steps: [
    {
      step: 1,
      action: "Usuario ve incidente con status='Pendiente'",
      code: "<Badge>Pendiente</Badge>",
      ui: "Badge gris"
    },
    {
      step: 2,
      action: "Usuario abre Select y selecciona 'En atencion'",
      event: "onValueChange('En atencion')",
      handler: "handleStatusChange('incident-123', 'En atencion')"
    },
    {
      step: 3,
      action: "Frontend valida",
      checks: [
        "✅ Estado válido",
        "✅ Incidente existe",
        "✅ Hay token"
      ],
      uiChange: "Muestra spinner: 🔄 Actualizando..."
    },
    {
      step: 4,
      action: "Llama IncidentService.updateIncidentStatus",
      params: {
        id: "incident-123",
        newStatus: "En atencion",
        severity: "Baja"
      }
    },
    {
      step: 5,
      action: "Servicio mapea estado",
      mapping: "'En atencion' → 'En Proceso'"
    },
    {
      step: 6,
      action: "Construye payload",
      payload: {
        estado: "En Proceso",
        nivelDeGravedad: "Baja"
      }
    },
    {
      step: 7,
      action: "PUT a AWS endpoint",
      method: "PUT",
      url: "/incidentes/incident-123/estado",
      headers: "Authorization: Bearer {token}"
    },
    {
      step: 8,
      action: "Backend recibe y procesa",
      subSteps: [
        "✅ Valida token JWT",
        "✅ Obtiene incidente de DynamoDB",
        "✅ Actualiza estado a 'En Proceso'",
        "✅ Guarda en DynamoDB"
      ]
    },
    {
      step: 9,
      action: "Backend retorna 200 OK",
      response: {
        message: "Incidente actualizado",
        incidente: {
          id: "incident-123",
          estado: "En Proceso",
          updatedAt: "2025-11-16T14:30:15Z"
        }
      }
    },
    {
      step: 10,
      action: "Frontend procesa respuesta",
      checks: [
        "✅ res.success === true",
        "✅ Limpia updatingId",
        "✅ Limpia errorId"
      ]
    },
    {
      step: 11,
      action: "Llama onUpdateStatus callback",
      parentUpdate: "Dad.incidents actualiza el estado"
    },
    {
      step: 12,
      action: "UI se actualiza",
      final: {
        badge: "En atencion (azul)",
        select: "En Atención",
        spinner: "Desaparece",
        error: "Sin error"
      }
    }
  ]
};

// ============================================================================
// EJEMPLO 7: Estructura de datos después de cambio exitoso
// ============================================================================

const dataStructureAfterUpdate = {
  before: {
    incident: {
      id: "incident-123",
      status: "Pendiente",
      severity: "Baja",
      description: "Fuga de agua en pasillo",
      location: "Edificio A, Piso 2"
    }
  },
  
  after: {
    incident: {
      id: "incident-123",
      status: "En atencion",    // ← Actualizado
      severity: "Baja",
      description: "Fuga de agua en pasillo",
      location: "Edificio A, Piso 2",
      updatedAt: "2025-11-16T14:30:15Z"  // ← Timestamp actualizado
    }
  }
};

// ============================================================================
// NOTAS DE IMPLEMENTACIÓN
// ============================================================================

const implementationNotes = {
  "Mapeo de Estados": {
    razon: "UI muestra estados amigables, backend usa valores estandarizados",
    beneficio: "Cambios independientes en frontend/backend sin romper"
  },
  
  "Validación en Frontend": {
    razon: "Prevenir errores antes de hacer llamadas al backend",
    beneficio: "Mejor UX, menos carga en servidor"
  },
  
  "Estados de Carga": {
    razon: "Feedback visual al usuario",
    beneficio: "Usuario sabe que algo está sucediendo"
  },
  
  "Manejo de Errores": {
    razon: "Pueden ocurrir muchos tipos de errores",
    beneficio: "Usuario ve qué falló y puede reintentar"
  },
  
  "Auto-limpieza": {
    razon: "Errores que desaparecen automáticamente",
    beneficio: "UI limpia, no molesta al usuario"
  },
  
  "Token en Headers": {
    razon: "Backend valida identidad del usuario",
    beneficio: "Seguridad, auditoría, permisos"
  }
};

export {
  exampleValidation,
  apiCall,
  successResponse,
  uiAfterSuccess,
  connectionErrorFlow,
  uiWithError,
  invalidStatusFlow,
  expiredTokenFlow,
  mappingExample,
  completeTrace,
  dataStructureAfterUpdate,
  implementationNotes
};
