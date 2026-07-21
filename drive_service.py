import os
from google.oauth2.service_account import Credentials
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload
import traceback
import asyncio

SCOPES = ['https://www.googleapis.com/auth/drive.file', 'https://www.googleapis.com/auth/drive.metadata']

from google.oauth2.credentials import Credentials as OAuthCredentials

def get_drive_service():
    """Initializes and returns the Google Drive v3 service."""
    creds = None
    
    # 1. Intentar cargar el token de usuario (OAuth2)
    if os.path.exists('token.json'):
        try:
            creds = OAuthCredentials.from_authorized_user_file('token.json', SCOPES)
        except Exception as e:
            print(f"Error cargando token.json: {e}")
            
    # 2. Si no hay token o expiró sin refresh token, usar Service Account
    if not creds or not creds.valid:
        creds_path = os.getenv('GOOGLE_APPLICATION_CREDENTIALS', 'credentials.json')
        if os.path.exists(creds_path) and not creds:
            try:
                creds = Credentials.from_service_account_file(creds_path, scopes=SCOPES)
            except Exception as e:
                print(f"Error cargando credentials.json: {e}")
                
    if not creds:
        print("Warning: Ni token.json ni credentials.json encontrados. La subida a Drive no funcionará.")
        return None

    try:
        service = build('drive', 'v3', credentials=creds)
        return service
    except Exception as e:
        print(f"Error inicializando Drive Service: {e}")
        return None

def get_or_create_folder(service, parent_id: str, folder_name: str) -> str:
    """Busca una carpeta por nombre dentro de un parent_id. Si no existe, la crea."""
    query = f"name='{folder_name}' and mimeType='application/vnd.google-apps.folder' and '{parent_id}' in parents and trashed=false"
    
    try:
        response = service.files().list(
            q=query,
            spaces='drive',
            fields='files(id, name)',
            supportsAllDrives=True,
            includeItemsFromAllDrives=True
        ).execute()
        
        files = response.get('files', [])
        
        if files:
            # La carpeta ya existe
            return files[0].get('id')
            
        # Si no existe, la creamos
        file_metadata = {
            'name': folder_name,
            'mimeType': 'application/vnd.google-apps.folder',
            'parents': [parent_id]
        }
        
        folder = service.files().create(
            body=file_metadata,
            fields='id',
            supportsAllDrives=True
        ).execute()
        
        return folder.get('id')
        
    except Exception as e:
        print(f"Error buscando/creando la carpeta '{folder_name}': {e}")
        traceback.print_exc()
        return None

def resolve_path(service, root_id: str, path_parts: list[str]) -> str:
    """Itera sobre path_parts creando la estructura de carpetas de forma anidada y retorna el ID final."""
    current_parent_id = root_id
    
    if not path_parts:
        return current_parent_id
        
    for part in path_parts:
        if not part:
            continue
        # Sanitizamos el nombre de la carpeta por si acaso
        safe_part = str(part).replace("/", "-").replace("\\", "-").strip()
        new_parent_id = get_or_create_folder(service, current_parent_id, safe_part)
        
        if not new_parent_id:
            # Si falla la creación de una subcarpeta, devolvemos el último parent válido (o la raíz)
            print(f"Advertencia: No se pudo crear/resolver la subcarpeta '{safe_part}'. Guardando en nivel superior.")
            return current_parent_id
            
        current_parent_id = new_parent_id
        
    return current_parent_id

def upload_to_drive(file_path: str, file_name: str, root_folder_id: str, path_parts: list[str] = None) -> str | None:
    """
    Sube un archivo a Google Drive, organizándolo dinámicamente en subcarpetas.
    """
    service = get_drive_service()
    if not service or not root_folder_id:
        return None

    target_folder_id = root_folder_id
    
    # 1. Resolver o crear la ruta dinámica de carpetas
    if path_parts:
        print(f"Resolviendo ruta dinámica en Drive: {' / '.join(path_parts)}")
        target_folder_id = resolve_path(service, root_folder_id, path_parts)

    # 2. Subir el archivo a la carpeta destino
    try:
        file_metadata = {
            'name': file_name,
            'parents': [target_folder_id]
        }
        media = MediaFileUpload(file_path, resumable=True)
        
        uploaded_file = service.files().create(
            body=file_metadata,
            media_body=media,
            fields='id, webViewLink',
            supportsAllDrives=True
        ).execute()
        
        print(f"Archivo subido exitosamente a la carpeta ID: {target_folder_id}. ID Archivo: {uploaded_file.get('id')}")
        
        return uploaded_file.get('webViewLink')
            
    except Exception as e:
        print(f"Error subiendo el archivo: {e}")
        traceback.print_exc()
        return None
