import os
from dotenv import load_dotenv
import drive_service

# Cargar variables del .env
load_dotenv()

def test_upload():
    # 1. Crear un archivo de prueba
    test_filename = "prueba_vips_steam.txt"
    with open(test_filename, "w") as f:
        f.write("¡Hola! Si puedes leer esto, la integración de Google Drive con Centro STEAM está funcionando perfectamente.")
    
    print("Archivo local de prueba creado.")
    
    # 2. Obtener el ID de la carpeta desde el .env
    folder_id = os.getenv("DRIVE_FOLDER_OFICIAL")
    if not folder_id:
        print("❌ Error: No se encontró DRIVE_FOLDER_OFICIAL en las variables de entorno.")
        return

    print(f"Intentando subir el archivo a la carpeta con ID: {folder_id}...")

    # 3. Llamar al servicio para subir el archivo
    link = drive_service.upload_to_drive(
        file_path=test_filename,
        file_name="Prueba_Dinamica_VIPS.txt",
        root_folder_id=folder_id,
        path_parts=["Pruebas_Sistema", "2026"]
    )

    if link:
        print("\n✅ ¡ÉXITO!")
        print(f"El archivo fue subido correctamente a Google Drive.")
        print(f"Link público del archivo: {link}")
    else:
        print("\n❌ Falló la subida del archivo. Revisa los mensajes de error arriba.")

    # 4. Limpiar el archivo local
    if os.path.exists(test_filename):
        os.remove(test_filename)

if __name__ == "__main__":
    test_upload()
