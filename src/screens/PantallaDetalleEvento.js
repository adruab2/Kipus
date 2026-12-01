import React, { useContext, useState } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  StyleSheet,
  Alert,
  TouchableOpacity,
  Linking,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { EventoContext } from '../context/EventoContext';
import BotonAccion from '../components/BotonAccion';
import ConfirmacionInscripcionModal from '../components/ConfirmacionInscripcionModal';
import BannerNotificacion from '../components/BannerNotificacion';
import { notificarInscripcionInstantanea } from '../utils/notificaciones';
import { colors } from '../theme';

export default function PantallaDetalleEvento({ route, navigation }) {
  const params = route.params || {};
  const idBuscado = params.evento?.id || params.eventoId || params.id;

  const {
    eventos,
    usuarioActual,
    alternarInscripcion,
    eliminarEvento,
    reportarEvento,
    restaurarEvento,
  } = useContext(EventoContext);

  const [procesando, setProcesando] = useState(false);
  const [modalConfirmarVisible, setModalConfirmarVisible] = useState(false);
  const [banner, setBanner] = useState({
    visible: false,
    titulo: '',
    mensaje: '',
    tipo: 'exito',
  });

  const evento =
    eventos.find((e) => e.id === idBuscado) || params.evento || {};

  const esAdmin = usuarioActual?.rol === 'admin';
  const esPropio = Boolean(
    evento.creadoPor && usuarioActual?.id && evento.creadoPor === usuarioActual.id
  );
  const puedeGestionar = esAdmin || esPropio;
  const requiereRevision = evento.oculto || (evento.reportes ?? 0) > 0;
  const estaInscrito =
    usuarioActual?.inscripciones?.includes(evento.id) || false;

  const confirmarInscripcion = async () => {
    setProcesando(true);
    try {
      const resultado = await alternarInscripcion(evento.id);
      setModalConfirmarVisible(false);

      if (resultado?.inscrito) {
        await notificarInscripcionInstantanea(evento);
        setBanner({
          visible: true,
          titulo: 'Inscripción confirmada',
          mensaje: `Te inscribiste a "${evento.titulo}".`,
          tipo: 'exito',
        });
      } else {
        setBanner({
          visible: true,
          titulo: 'Inscripción cancelada',
          mensaje: `Liberaste tu cupo en "${evento.titulo}".`,
          tipo: 'neutral',
        });
      }
    } catch (error) {
      setModalConfirmarVisible(false);
      Alert.alert(
        'Error',
        error?.message || 'No se pudo actualizar tu inscripción.'
      );
    } finally {
      setProcesando(false);
    }
  };

  const confirmarReporte = () => {
    Alert.alert(
      'Reportar Taller',
      '¿Consideras que este anuncio contiene spam, información falsa o contenido inapropiado?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Reportar',
          style: 'destructive',
          onPress: async () => {
            setProcesando(true);
            try {
              const res = await reportarEvento(evento.id);
              if (res?.yaReportado) {
                Alert.alert(
                  'Aviso',
                  'Ya enviaste un reporte para este taller anteriormente.'
                );
              } else if (res?.oculto) {
                Alert.alert(
                  'Taller ocultado',
                  'Gracias por ayudar a cuidar la comunidad. El anuncio alcanzó el límite de reportes y pasó a revisión de un administrador.'
                );
                navigation.goBack();
              } else {
                setBanner({
                  visible: true,
                  titulo: 'Reporte enviado',
                  mensaje: 'Tu reporte quedó registrado para revisión.',
                  tipo: 'neutral',
                });
              }
            } catch (error) {
              Alert.alert(
                'Error',
                error?.message || 'No se pudo registrar el reporte.'
              );
            } finally {
              setProcesando(false);
            }
          },
        },
      ]
    );
  };

  const manejarRestaurar = async () => {
    setProcesando(true);
    try {
      await restaurarEvento(evento.id);
      setBanner({
        visible: true,
        titulo: 'Todo en orden',
        mensaje: 'Los reportes se limpiaron y el taller está activo.',
        tipo: 'exito',
      });
    } catch (error) {
      Alert.alert(
        'Error',
        error?.message || 'No se pudo actualizar el estado del taller.'
      );
    } finally {
      setProcesando(false);
    }
  };

  const abrirEnMapa = async () => {
    const tieneCoordenadas =
      evento.latitud !== null &&
      evento.latitud !== undefined &&
      evento.longitud !== null &&
      evento.longitud !== undefined;

    const etiqueta = encodeURIComponent(evento.ubicacionNombre || evento.titulo);

    let url = '';
    if (tieneCoordenadas) {
      const lat = evento.latitud;
      const lng = evento.longitud;
      url =
        Platform.OS === 'ios'
          ? `maps:0,0?q=${etiqueta}@${lat},${lng}`
          : `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
    } else if (evento.ubicacionNombre?.trim()) {
      url = `https://www.google.com/maps/search/?api=1&query=${etiqueta}`;
    } else {
      return;
    }

    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Error', 'No se pudo abrir la aplicación de mapas.');
    }
  };

  const confirmarEliminacion = () => {
    Alert.alert(
      'Eliminar Taller',
      `¿Estás seguro de eliminar "${evento.titulo}"? Esta acción no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            setProcesando(true);
            try {
              await eliminarEvento(evento.id);
              navigation.goBack();
            } catch (error) {
              Alert.alert(
                'Error',
                error?.message || 'No se pudo eliminar el taller.'
              );
              setProcesando(false);
            }
          },
        },
      ]
    );
  };

  const tieneUbicacion =
    Boolean(evento.ubicacionNombre?.trim()) ||
    (evento.latitud !== null &&
      evento.latitud !== undefined &&
      evento.longitud !== null &&
      evento.longitud !== undefined);

  return (
    <View style={estilos.contenedor}>
      <ScrollView
        style={estilos.contenedor}
        contentContainerStyle={estilos.contenido}
      >
        <Image source={{ uri: evento.imagen }} style={estilos.imagenPortada} />

        <View style={estilos.cuerpo}>
          <View style={estilos.filaBadges}>
            <View style={estilos.badgeCategoria}>
              <Text style={estilos.textoCategoria}>{evento.categoria}</Text>
            </View>
            {esPropio && (
              <View style={estilos.badgePropio}>
                <Text style={estilos.textoPropio}>Publicado por ti</Text>
              </View>
            )}
            {evento.oculto && (
              <View style={estilos.badgeOculto}>
                <Text style={estilos.textoOculto}>
                  Oculto por moderación ({evento.reportes ?? 0} reportes)
                </Text>
              </View>
            )}
            {!evento.oculto && esAdmin && (evento.reportes ?? 0) > 0 && (
              <View style={estilos.badgeAlerta}>
                <Text style={estilos.textoAlerta}>
                  {evento.reportes} reporte(s) en revisión
                </Text>
              </View>
            )}
          </View>

          <Text style={estilos.titulo}>{evento.titulo}</Text>

          <View style={estilos.tarjetaInfo}>
            <Text style={estilos.etiquetaInfo}>Fecha y Horario</Text>
            <Text style={estilos.valorInfo}>{evento.fecha}</Text>

            {tieneUbicacion && (
              <View style={estilos.bloqueUbicacion}>
                <Text style={estilos.etiquetaInfo}>Ubicación / Sede</Text>
                {Boolean(evento.ubicacionNombre?.trim()) && (
                  <Text style={estilos.valorInfo}>{evento.ubicacionNombre}</Text>
                )}
                {evento.latitud !== null &&
                  evento.latitud !== undefined &&
                  evento.longitud !== null &&
                  evento.longitud !== undefined && (
                    <Text style={estilos.coordenadas}>
                      GPS: {evento.latitud}, {evento.longitud}
                    </Text>
                  )}

                <TouchableOpacity style={estilos.botonMapa} onPress={abrirEnMapa}>
                  <Text style={estilos.textoBotonMapa}>Abrir en Mapa</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {Boolean(evento.acercaDe?.trim()) && (
            <View style={estilos.seccion}>
              <Text style={estilos.subtitulo}>Acerca del Taller</Text>
              <Text style={estilos.parrafo}>{evento.acercaDe}</Text>
            </View>
          )}

          {Array.isArray(evento.secciones) &&
            evento.secciones.map((sec, idx) => (
              <View key={idx} style={estilos.seccion}>
                {Boolean(sec.titulo) && (
                  <Text style={estilos.subtitulo}>{sec.titulo}</Text>
                )}
                {Boolean(sec.contenido) && (
                  <Text style={estilos.parrafo}>{sec.contenido}</Text>
                )}
              </View>
            ))}

          {Boolean(evento.consejo?.trim()) && (
            <View style={estilos.cajaConsejo}>
              <Text style={estilos.tituloConsejo}>Recomendación</Text>
              <Text style={estilos.textoConsejo}>{evento.consejo}</Text>
            </View>
          )}

          <View style={estilos.contenedorAcciones}>
            {procesando ? (
              <ActivityIndicator size="large" color={colors.primary} />
            ) : puedeGestionar ? (
              <>
                <BotonAccion
                  titulo="Editar Taller"
                  variante="primary"
                  onPress={() => navigation.navigate('EditarEvento', { evento })}
                />
                <BotonAccion
                  titulo="Eliminar Taller"
                  variante="danger"
                  onPress={confirmarEliminacion}
                />
                {esAdmin && requiereRevision && (
                  <BotonAccion
                    titulo={
                      evento.oculto
                        ? 'Todo en orden (Restaurar al Tablero)'
                        : 'Todo en orden (Limpiar Reportes)'
                    }
                    variante="success"
                    onPress={manejarRestaurar}
                  />
                )}
              </>
            ) : (
              <>
                <BotonAccion
                  titulo={
                    estaInscrito
                      ? 'Cancelar Inscripción'
                      : 'Inscribirme en este Taller'
                  }
                  variante={estaInscrito ? 'outline' : 'primary'}
                  onPress={() => setModalConfirmarVisible(true)}
                />
                <TouchableOpacity
                  style={estilos.botonReportar}
                  onPress={confirmarReporte}
                >
                  <Text style={estilos.textoBotonReportar}>
                    Reportar anuncio inapropiado
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </ScrollView>

      <ConfirmacionInscripcionModal
        visible={modalConfirmarVisible}
        evento={evento}
        estaInscrito={estaInscrito}
        cargando={procesando}
        onCancelar={() => setModalConfirmarVisible(false)}
        onConfirmar={confirmarInscripcion}
      />

      <BannerNotificacion
        visible={banner.visible}
        titulo={banner.titulo}
        mensaje={banner.mensaje}
        tipo={banner.tipo}
        onOcultar={() => setBanner((prev) => ({ ...prev, visible: false }))}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    flex: 1,
    backgroundColor: colors.background,
  },
  contenido: {
    paddingBottom: 70,
  },
  imagenPortada: {
    width: '100%',
    height: 220,
    backgroundColor: colors.borderLight,
  },
  cuerpo: {
    padding: 16,
  },
  filaBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  badgeCategoria: {
    backgroundColor: colors.institutionalSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  textoCategoria: {
    color: colors.institutional,
    fontSize: 12,
    fontWeight: 'bold',
  },
  badgePropio: {
    backgroundColor: '#E6FFFA',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  textoPropio: {
    color: '#234E52',
    fontSize: 12,
    fontWeight: 'bold',
  },
  badgeOculto: {
    backgroundColor: '#FED7D7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  textoOculto: {
    color: '#9B2C2C',
    fontSize: 12,
    fontWeight: 'bold',
  },
  badgeAlerta: {
    backgroundColor: '#FEFCBF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  textoAlerta: {
    color: '#975A16',
    fontSize: 12,
    fontWeight: 'bold',
  },
  titulo: {
    fontSize: 22,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 14,
  },
  tarjetaInfo: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: 16,
  },
  etiquetaInfo: {
    fontSize: 12,
    fontWeight: 'bold',
    color: colors.muted,
    marginBottom: 2,
  },
  valorInfo: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  bloqueUbicacion: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  coordenadas: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  botonMapa: {
    marginTop: 8,
    alignSelf: 'flex-start',
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primary,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  textoBotonMapa: {
    color: colors.primary,
    fontWeight: 'bold',
    fontSize: 13,
  },
  seccion: {
    marginBottom: 16,
  },
  subtitulo: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 6,
  },
  parrafo: {
    fontSize: 15,
    color: colors.text,
    lineHeight: 22,
  },
  cajaConsejo: {
    backgroundColor: colors.surface,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
  },
  tituloConsejo: {
    fontSize: 13,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: 4,
  },
  textoConsejo: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 20,
  },
  contenedorAcciones: {
    marginTop: 4,
    gap: 8,
  },
  botonReportar: {
    marginTop: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  textoBotonReportar: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
});