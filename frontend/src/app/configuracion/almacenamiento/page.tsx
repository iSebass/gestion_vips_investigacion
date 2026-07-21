import { Metadata } from 'next';
import ConfiguracionAlmacenamientoClient from './ConfiguracionAlmacenamientoClient';

export const metadata: Metadata = {
  title: 'Configuración de Almacenamiento | VIPS',
  description: 'Gestión de la configuración de Google Drive para la plataforma VIPS',
};

export default function ConfiguracionAlmacenamientoPage() {
  return <ConfiguracionAlmacenamientoClient />;
}
