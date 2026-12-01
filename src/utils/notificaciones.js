import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

export const CANAL_TALLERES = 'kipus-talleres-instantaneo';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function inicializarNotificaciones() {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CANAL_TALLERES, {
        name: 'Notificaciones de Talleres',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 180, 120, 180],
        lightColor: '#8B1E1E',
        sound: 'default',
      });
    }

    const { status: estadoActual } = await Notifications.getPermissionsAsync();
    if (estadoActual === 'granted') {
      return true;
    }

    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch {
    return false;
  }
}

export async function notificarInscripcionInstantanea(evento) {
  if (!evento?.id) return;

  const permitido = await inicializarNotificaciones();
  if (!permitido) return;

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Inscripción confirmada',
        body: `Te inscribiste a "${evento.titulo}" (${evento.fecha || 'Taller comunitario'}).`,
        data: { eventoId: evento.id },
        sound: 'default',
        ...(Platform.OS === 'android' ? { channelId: CANAL_TALLERES } : {}),
      },
      trigger: null,
    });
  } catch {
    // Evita bloquear la interfaz si el dispositivo restringe alertas
  }
}

export async function notificarTallerPublicado(evento) {
  const permitido = await inicializarNotificaciones();
  if (!permitido) return;

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Taller publicado',
        body: `"${evento.titulo}" ya se encuentra disponible en el tablero.`,
        data: evento?.id ? { eventoId: evento.id } : {},
        sound: 'default',
        ...(Platform.OS === 'android' ? { channelId: CANAL_TALLERES } : {}),
      },
      trigger: null,
    });
  } catch {
    // No interrumpe el guardado
  }
}