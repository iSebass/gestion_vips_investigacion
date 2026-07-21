import os
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import InstalledAppFlow

# Solo ocupamos permisos para escribir y subir archivos
SCOPES = ['https://www.googleapis.com/auth/drive.file', 'https://www.googleapis.com/auth/drive.metadata']

def authenticate():
    creds = None
    
    # Verifica si el token ya existe
    if os.path.exists('token.json'):
        print("El archivo token.json ya existe. Si quieres regenerarlo, bórralo y vuelve a ejecutar este script.")
        return
        
    # El archivo client_secret.json lo descargas desde Google Cloud Console (ID de cliente OAuth - App de Escritorio)
    if not os.path.exists('client_secret.json'):
        print("ERROR: No se encontró el archivo client_secret.json.")
        print("1. Ve a Google Cloud Console > APIs y Servicios > Credenciales")
        print("2. Crea una credencial de tipo 'ID de cliente de OAuth' para 'App de escritorio'")
        print("3. Descarga el JSON, renómbralo a 'client_secret.json' y ponlo en esta misma carpeta.")
        return
        
    print("Iniciando flujo de autenticación...")
    flow = InstalledAppFlow.from_client_secrets_file('client_secret.json', SCOPES)
    
    # Esto abrirá el navegador para que el usuario inicie sesión
    creds = flow.run_local_server(port=0)
    
    # Guardamos las credenciales para la próxima vez
    with open('token.json', 'w') as token:
        token.write(creds.to_json())
        
    print("\n¡Autenticación exitosa! Se ha creado el archivo 'token.json'.")
    print("Ya puedes cerrar esta ventana y usar la aplicación normalmente.")

if __name__ == '__main__':
    authenticate()
