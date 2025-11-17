// Servicio de API REST para integración con el backend

const API_BASE_URL_SEGURIDAD = 'https://t0j3621dni.execute-api.us-east-1.amazonaws.com';
const API_BASE_URL_INCIDENTES = 'https://xzvr9v0w86.execute-api.us-east-1.amazonaws.com';
const API_BASE_URL_VALIDAR_TOKEN = 'https://3lp5hoedy7.execute-api.us-east-1.amazonaws.com';
const API_BASE_URL_ESTADO_INCIDENTE = 'https://qtnopzqirh.execute-api.us-east-1.amazonaws.com';

// Mapeo de roles: Frontend -> Backend
const ROLE_MAPPING: Record<string, string> = {
  'Estudiante': 'usuario',
  'Trabajador': 'usuario',
  'Administrador': 'administrativo',
};

// Mapeo inverso: Backend -> Frontend
const ROLE_MAPPING_INVERSE: Record<string, string> = {
  'usuario': 'Estudiante', // Por defecto, pero se ajusta según contexto
  'administrativo': 'Administrador',
};

// Tipos de respuesta del backend
interface BackendUser {
  email: string;
  rol: string;
  area: string;
  createdAt?: string;
}

interface RegisterResponse {
  message: string;
  token: string;
  user: BackendUser;
}

interface LoginResponse {
  message: string;
  token: string;
  user: BackendUser;
}

interface IncidentResponse {
  message: string;
  incidente: any;
}

interface ErrorResponse {
  message: string;
  detail?: string;
}

// Storage para el token
class TokenStorage {
  private static readonly TOKEN_KEY = 'alerta_utec_token';
  private static readonly USER_KEY = 'alerta_utec_user';

  static saveToken(token: string): void {
    localStorage.setItem(this.TOKEN_KEY, token);
  }

  static getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  static removeToken(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
  }

  static saveUser(user: any): void {
    localStorage.setItem(this.USER_KEY, JSON.stringify(user));
  }

  static getUser(): any | null {
    const user = localStorage.getItem(this.USER_KEY);
    return user ? JSON.parse(user) : null;
  }
}

// Servicio de Autenticación
export class AuthService {
  /**
   * Registrar un nuevo usuario
   */
  static async register(
    email: string,
    password: string,
    role: string,
    area: string,
    name?: string
  ): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      // Mapear rol del frontend al backend
      const backendRole = ROLE_MAPPING[role] || 'usuario';

      // Normalizar el área para el backend
      let backendArea = area;
      if (area === 'estudiantil') {
        backendArea = 'estudiantil';
      } else if (area === 'administrativo') {
        backendArea = 'administrativo';
      }

      const response = await fetch(`${API_BASE_URL_SEGURIDAD}/usuarios`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          password,
          rol: backendRole,
          area: backendArea,
        }),
      });

      const data: RegisterResponse | ErrorResponse = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: (data as ErrorResponse).message || 'Error al registrar usuario',
        };
      }

      const registerData = data as RegisterResponse;

      // Guardar token
      TokenStorage.saveToken(registerData.token);

      // Determinar el rol correcto del frontend
      let frontendRole = ROLE_MAPPING_INVERSE[registerData.user.rol];

      // Si el rol del backend es 'usuario', determinar si es Estudiante o Trabajador
      if (registerData.user.rol === 'usuario') {
        // Si el rol original era Trabajador, mantenerlo
        frontendRole = role === 'Trabajador' ? 'Trabajador' : 'Estudiante';
      }

      // Crear objeto de usuario compatible con el frontend
      const user = {
        id: registerData.user.email, // Usar email como ID
        name: name || registerData.user.email.split('@')[0],
        email: registerData.user.email,
        role: frontendRole,
        workArea: registerData.user.area,
      };

      // Guardar usuario
      TokenStorage.saveUser(user);

      return {
        success: true,
        data: {
          token: registerData.token,
          user,
        },
      };
    } catch (error) {
      console.error('Error en register:', error);
      return {
        success: false,
        error: 'Error de conexión con el servidor',
      };
    }
  }

  /**
   * Iniciar sesión
   */
  static async login(
    email: string,
    password: string
  ): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      const response = await fetch(`${API_BASE_URL_SEGURIDAD}/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const data: LoginResponse | ErrorResponse = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: (data as ErrorResponse).message || 'Credenciales inválidas',
        };
      }

      const loginData = data as LoginResponse;

      // Guardar token
      TokenStorage.saveToken(loginData.token);

      // Determinar el rol correcto del frontend basándose en rol y área
      let frontendRole: string;

      if (loginData.user.rol === 'administrativo') {
        frontendRole = 'Administrador';
      } else if (loginData.user.rol === 'usuario') {
        // Diferenciar entre Estudiante y Trabajador por el área
        if (loginData.user.area === 'estudiantil') {
          frontendRole = 'Estudiante';
        } else {
          frontendRole = 'Trabajador';
        }
      } else {
        frontendRole = 'Estudiante'; // Por defecto
      }

      // Crear objeto de usuario compatible con el frontend
      const user = {
        id: loginData.user.email,
        name: loginData.user.email.split('@')[0],
        email: loginData.user.email,
        role: frontendRole,
        workArea: loginData.user.area,
      };

      // Guardar usuario
      TokenStorage.saveUser(user);

      return {
        success: true,
        data: {
          token: loginData.token,
          user,
        },
      };
    } catch (error) {
      console.error('Error en login:', error);
      return {
        success: false,
        error: 'Error de conexión con el servidor',
      };
    }
  }

  /**
   * Cerrar sesión
   */
  static logout(): void {
    TokenStorage.removeToken();
  }

  /**
   * Obtener token actual
   */
  static getToken(): string | null {
    return TokenStorage.getToken();
  }

  /**
   * Obtener usuario actual
   */
  static getCurrentUser(): any | null {
    return TokenStorage.getUser();
  }

  /**
   * Verificar si hay sesión activa
   */
  static isAuthenticated(): boolean {
    return !!TokenStorage.getToken();
  }
}

// Servicio de Incidentes
export class IncidentService {
  // Convierte un incidente devuelto por el backend a la forma usada por la UI
  // Normaliza campos: id, category, description, severity, location, floor,
  // userEmail/userName, status (map backend->UI), createdAt/updatedAt (Date)
  static mapBackendIncident(it: any) {
    const mapStatus = (backendStatus: string | undefined) => {
      if (!backendStatus) return 'Pendiente';
      const s = backendStatus.toLowerCase();
      if (s.includes('report') || s.includes('reportado')) return 'Pendiente';
      if (s.includes('proceso') || s.includes('en proceso') || s.includes('en proceso')) return 'En atencion';
      if (s.includes('finaliz') || s.includes('termin') || s.includes('complet')) return 'Terminado';
      // fallback: if already matches UI values, return as-is
      if (['pendiente', 'en atencion', 'terminado'].includes(backendStatus)) return backendStatus;
      return 'Pendiente';
    };

    const createdAt = it.createdAt ? new Date(it.createdAt) : new Date();
    const updatedAt = it.updatedAt ? new Date(it.updatedAt) : createdAt;

    const userEmail = it.createdByEmail || it.userEmail || '';
    const userName = userEmail ? userEmail.split('@')[0] : (it.createdByName || it.userName || '');

    return {
      id: it.id,
      category: it.categoria || it.category || '',
      description: it.descripcion || it.description || '',
      severity: it.nivelDeGravedad || it.severity || 'Media',
      location: it.ubicacion || it.location || '',
      floor: it.piso || it.floor || '',
      userId: it.createdByEmail || it.userId || '',
      userName,
      userEmail,
      status: mapStatus(it.estado || it.status),
      createdAt,
      updatedAt,
      priority: it.priority || 0,
      areaResponsable: it.areaResponsable || it.assignedArea || '',
    };
  }
  /**
   * Crear un nuevo incidente
   */
  static async createIncident(incident: {
    description: string;
    category: string;
    severity: string;
    location: string;
    floor?: string;
    assignedArea: string;
  }): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      const token = TokenStorage.getToken();

      if (!token) {
        return {
          success: false,
          error: 'No hay sesión activa',
        };
      }

      // Mapear severidad del frontend al backend
      const severityMapping: Record<string, string> = {
        'Baja': 'bajo',
        'Media': 'medio',
        'Alta': 'alto',
        'Crítica': 'critico',
      };

      const response = await fetch(`${API_BASE_URL_INCIDENTES}/incidentes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          estado: 'Pendiente',
          nivelDeGravedad: severityMapping[incident.severity] || 'medio',
          descripcion: incident.description,
          ubicacion: incident.location,
          piso: incident.floor || '',
          categoria: incident.category,
        }),
      });

      const data: IncidentResponse | ErrorResponse = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: (data as ErrorResponse).message || 'Error al crear incidente',
        };
      }

      return {
        success: true,
        data: (data as IncidentResponse).incidente,
      };
    } catch (error) {
      console.error('Error en createIncident:', error);
      return {
        success: false,
        error: 'Error de conexión con el servidor',
      };
    }
  }

  /**
   * Eliminar un incidente
   */
  static async deleteIncident(id: string): Promise<{ success: boolean; error?: string }> {
    try {
      const token = TokenStorage.getToken();

      if (!token) {
        return {
          success: false,
          error: 'No hay sesión activa',
        };
      }

      const response = await fetch(`${API_BASE_URL_INCIDENTES}/incidentes/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const data: ErrorResponse = await response.json();
        return {
          success: false,
          error: data.message || 'Error al eliminar incidente',
        };
      }

      return {
        success: true,
      };
    } catch (error) {
      console.error('Error en deleteIncident:', error);
      return {
        success: false,
        error: 'Error de conexión con el servidor',
      };
    }
  }

  /**
   * Actualizar estado de un incidente
   * PUT /incidentes/{id}/estado
   * 
   * Mapea el estado UI a valores esperados por el backend:
   * - UI "Pendiente" → Backend "Pendiente"
   * - UI "En atencion" → Backend "En Proceso"
   * - UI "Terminado" → Backend "Finalizado"
   * 
   * @param id - ID del incidente a actualizar
   * @param newStatus - Nuevo estado en formato UI (Pendiente | En atencion | Terminado)
   * @param severity - Severidad del incidente (opcional, para contexto)
   * @returns Objeto con { success, data, error }
   */
  static async updateIncidentStatus(
    id: string,
    newStatus: 'Pendiente' | 'En atencion' | 'Terminado',
    severity?: string
  ): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      // Validar que el ID no esté vacío
      if (!id || typeof id !== 'string' || id.trim() === '') {
        return {
          success: false,
          error: 'ID del incidente inválido',
        };
      }

      // Validar que el status sea válido
      const validStatuses = ['Pendiente', 'En atencion', 'Terminado'];
      if (!validStatuses.includes(newStatus)) {
        return {
          success: false,
          error: `Estado inválido: ${newStatus}. Debe ser uno de: ${validStatuses.join(', ')}`,
        };
      }

      const token = TokenStorage.getToken();

      if (!token) {
        return {
          success: false,
          error: 'No hay sesión activa. Por favor, inicia sesión nuevamente.',
        };
      }

      // Map UI statuses to backend expected values
      const statusMapping: Record<string, string> = {
        'Pendiente': 'Pendiente',
        'En atencion': 'En Proceso',
        'Terminado': 'Finalizado',
      };

      const backendStatus = statusMapping[newStatus];

      // Construir payload siguiendo la especificación del backend
      const payload = {
        estado: backendStatus,
        ...(severity && { nivelDeGravedad: severity }),
      };

      const endpoint = `${API_BASE_URL_ESTADO_INCIDENTE}/incidentes/${id}/estado`;

      const response = await fetch(endpoint, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data: IncidentResponse | ErrorResponse = await response.json();

      if (!response.ok) {
        const errorMessage = (data as ErrorResponse).message || 'Error al actualizar estado del incidente';
        console.error(`[updateIncidentStatus] HTTP ${response.status}:`, errorMessage);
        return {
          success: false,
          error: errorMessage,
        };
      }

      return {
        success: true,
        data: (data as IncidentResponse).incidente,
      };
    } catch (error) {
      console.error('Error en updateIncidentStatus:', error);
      
      // Diferenciar tipos de errores
      let errorMessage = 'Error de conexión con el servidor';
      if (error instanceof TypeError) {
        errorMessage = 'No se pudo conectar al servidor. Verifica tu conexión a internet.';
      }

      return {
        success: false,
        error: errorMessage,
      };
    }
  }

    /**
     * Listar incidentes filtrados por área (y filtros opcionales)
     * GET /admin/incidentes?areaResponsable=...&estado=...&nivelDeGravedad=...
     */
    static async listIncidentsByArea(
      area: string,
      filters?: { estado?: string; nivelDeGravedad?: string }
    ): Promise<{ success: boolean; data?: { items: any[]; count: number }; error?: string }> {
      try {
        if (!area || typeof area !== 'string' || area.trim() === '') {
          return { success: false, error: 'Área requerida' };
        }

        const token = TokenStorage.getToken();
        if (!token) return { success: false, error: 'No hay sesión activa' };

        const params = new URLSearchParams();
        params.set('areaResponsable', area);
        if (filters?.estado) params.set('estado', filters.estado);
        if (filters?.nivelDeGravedad) params.set('nivelDeGravedad', filters.nivelDeGravedad);

        const url = `${API_BASE_URL_INCIDENTES}/admin/incidentes?${params.toString()}`;

        const response = await fetch(url, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        const json = await response.json();

        if (!response.ok) {
          return { success: false, error: (json && json.message) || 'Error listando incidentes' };
        }

        const itemsRaw: any[] = (json.items || []).map((it: any) => IncidentService.mapBackendIncident(it));

        return { success: true, data: { items: itemsRaw, count: json.count || itemsRaw.length } };
      } catch (err) {
        console.error('listIncidentsByArea error', err);
        return { success: false, error: 'Error de conexión' };
      }
    }

  /**
   * Listar todos los incidentes (endpoint público/admin)
   * GET https://8ht5ra7jbl.execute-api.us-east-1.amazonaws.com/admin/incidentes
   */
  static async listAllIncidents(): Promise<{ success: boolean; data?: { items: any[]; count: number }; error?: string }> {
    try {
      const token = TokenStorage.getToken();
      if (!token) return { success: false, error: 'No hay sesión activa' };

      const url = 'https://8ht5ra7jbl.execute-api.us-east-1.amazonaws.com/admin/incidentes';

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const json = await response.json();

      if (!response.ok) {
        return { success: false, error: (json && json.message) || 'Error listando incidentes' };
      }

      const items = (json.items || []).map((it: any) => IncidentService.mapBackendIncident(it));

      return { success: true, data: { items, count: json.count || items.length } };
    } catch (err) {
      console.error('listAllIncidents error', err);
      return { success: false, error: 'Error de conexión' };
    }
  }

  /**
   * Validar token de autenticación
   * POST /validar-token
   */
  static async validateToken(token: string): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      const response = await fetch(`${API_BASE_URL_VALIDAR_TOKEN}/validar-token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.message || 'Token inválido',
        };
      }

      return {
        success: true,
        data,
      };
    } catch (error) {
      console.error('Error en validateToken:', error);
      return {
        success: false,
        error: 'Error de conexión con el servidor',
      };
    }
  }
}

export { TokenStorage };
