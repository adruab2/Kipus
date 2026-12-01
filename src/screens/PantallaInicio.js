import React, { useContext, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Alert,
} from 'react-native';
import { EventoContext } from '../context/EventoContext';
import TarjetaEvento from '../components/TarjetaEvento';
import BotonAccion from '../components/BotonAccion';
import ConfirmacionInscripcionModal from '../components/ConfirmacionInscripcionModal';
import BannerNotificacion from '../components/BannerNotificacion';
import { notificarInscripcionInstantanea } from '../utils/notificaciones';

export default function PantallaInicio({ navigation }) {
  const {
    eventos,
    eliminarEvento,
    restaurarEvento,
    alternarInscripcion,
    usuarioActual,
  } = useContext(EventoContext);

  const [filtro, setFiltro] = useState('todos');
  const [modalVisible, setModalVisible] = useState(false);
  const [eventoAEliminar, setEventoAEliminar] = useState(null);

  const [eventoAConfirmar, setEventoAConfirmar] = useState(null);
  const [procesandoInscripcion, setProcesandoInscripcion] = useState(false);
  const [banner, setBanner] = useState({
    visible: false,
    titulo: '',
    mensaje: '',
    tipo: 'exito',
    eventoId: null,
  });

  if (!usuarioActual) return null;
  const rol = usuarioActual.rol;
  const esAdmin = rol === 'admin';

  const eventosConDatos = eventos.map((evento) => ({
    ...evento,
    inscrito: usuarioActual.inscripciones?.includes(evento.id) || false,
    esPropio: Boolean(evento.creadoPor && evento.creadoPor === usuarioActual.id),
  }));

  const eventosFiltrados = eventosConDatos.filter((evento) => {
    if (esAdmin) {
      if (filtro === 'reportados') {
        return evento.oculto || (evento.reportes ?? 0) > 0;
      }
      return true;
    }

    if (filtro === 'mios') {
      return evento.esPropio;
    }
    if (evento.oculto) {
      return false;
    }
    if (filtro === 'inscritos') {
      return evento.inscrito;
    }
    return true;
  });

  const confirmarAccionInscripcion = async () => {
    if (!eventoAConfirmar) return;

    const eventoSeleccionado = eventoAConfirmar;
    setProcesandoInscripcion(true);

    try {
      const resultado = await alternarInscripcion(eventoSeleccionado.id);
      setEventoAConfirmar(null);

      if (resultado?.inscrito) {
        await notificarInscripcionInstantanea(eventoSeleccionado);
        setBanner({
          visible: true,
          titulo: 'Inscripción confirmada',
          mensaje: `Te inscribiste a "${eventoSeleccionado.titulo}".`,
          tipo: 'exito',
          eventoId: eventoSeleccionado.id,
        });
      } else {
        setBanner({
          visible: true,
          titulo: 'Inscripción cancelada',
          mensaje: `Liberaste tu cupo en "${eventoSeleccionado.titulo}".`,
          tipo: 'neutral',
          eventoId: null,
        });
      }
    } catch (error) {
      setEventoAConfirmar(null);
      Alert.alert(
        'Error',
        error?.message || 'No se pudo actualizar tu inscripción.'
      );
    } finally {
      setProcesandoInscripcion(false);
    }
  };

  const confirmarEliminacion = (id) => {
    setEventoAEliminar(id);
    setModalVisible(true);
  };

  const ejecutarEliminacion = async () => {
    if (eventoAEliminar) {
      try {
        await eliminarEvento(eventoAEliminar);
      } catch (error) {
        Alert.alert('Error', error?.message || 'No se pudo eliminar el taller.');
      }
    }
    setModalVisible(false);
    setEventoAEliminar(null);
  };

  const manejarRestaurar = async (id) => {
    try {
      await restaurarEvento(id);
      setBanner({
        visible: true,
        titulo: 'Taller restaurado',
        mensaje: 'El anuncio vuelve a estar visible en el tablero público.',
        tipo: 'exito',
        eventoId: id,
      });
    } catch (error) {
      Alert.alert('Error', error?.message || 'No se pudo restaurar el taller.');
    }
  };

  return (
    <View style={estilos.contenedor}>
      <View style={estilos.barraSuperior}>
        <BotonAccion
          titulo="+ Publicar Nuevo Taller"
          variante="primary"
          onPress={() => navigation.navigate('CrearEvento')}
          estiloPersonalizado={{ marginBottom: 10 }}
        />

        {esAdmin ? (
          <View style={estilos.contenedorFiltros}>
            <TouchableOpacity
              style={[estilos.filtro, filtro === 'todos' && estilos.filtroActivo]}
              onPress={() => setFiltro('todos')}
            >
              <Text
                style={[
                  estilos.textoFiltro,
                  filtro === 'todos' && estilos.textoFiltroActivo,
                ]}
              >
                Todos ({eventosConDatos.length})
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                estilos.filtro,
                filtro === 'reportados' && estilos.filtroActivo,
              ]}
              onPress={() => setFiltro('reportados')}
            >
              <Text
                style={[
                  estilos.textoFiltro,
                  filtro === 'reportados' && estilos.textoFiltroActivo,
                ]}
              >
                Moderación (
                {
                  eventosConDatos.filter(
                    (e) => e.oculto || (e.reportes ?? 0) > 0
                  ).length
                }
                )
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={estilos.contenedorFiltros}>
            <TouchableOpacity
              style={[estilos.filtro, filtro === 'todos' && estilos.filtroActivo]}
              onPress={() => setFiltro('todos')}
            >
              <Text
                style={[
                  estilos.textoFiltro,
                  filtro === 'todos' && estilos.textoFiltroActivo,
                ]}
              >
                Tablero
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                estilos.filtro,
                filtro === 'inscritos' && estilos.filtroActivo,
              ]}
              onPress={() => setFiltro('inscritos')}
            >
              <Text
                style={[
                  estilos.textoFiltro,
                  filtro === 'inscritos' && estilos.textoFiltroActivo,
                ]}
              >
                Inscritos
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[estilos.filtro, filtro === 'mios' && estilos.filtroActivo]}
              onPress={() => setFiltro('mios')}
            >
              <Text
                style={[
                  estilos.textoFiltro,
                  filtro === 'mios' && estilos.textoFiltroActivo,
                ]}
              >
                Mis Talleres
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <FlatList
        data={eventosFiltrados}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TarjetaEvento
            evento={item}
            rol={rol}
            esPropio={item.esPropio}
            onPressDetalle={() =>
              navigation.navigate('DetalleEvento', { id: item.id })
            }
            onPressInscribir={() => setEventoAConfirmar(item)}
            onPressEditar={() =>
              navigation.navigate('EditarEvento', { id: item.id })
            }
            onPressEliminar={() => confirmarEliminacion(item.id)}
            onPressRestaurar={() => manejarRestaurar(item.id)}
          />
        )}
        contentContainerStyle={{ paddingBottom: 70 }}
        ListEmptyComponent={
          <Text style={estilos.textoVacio}>
            {filtro === 'reportados'
              ? 'No hay talleres reportados u ocultos pendientes de revisión.'
              : filtro === 'mios'
              ? 'Aún no has publicado ningún taller.'
              : 'No hay talleres disponibles en este momento.'}
          </Text>
        }
      />

      <ConfirmacionInscripcionModal
        visible={Boolean(eventoAConfirmar)}
        evento={eventoAConfirmar}
        estaInscrito={Boolean(eventoAConfirmar?.inscrito)}
        cargando={procesandoInscripcion}
        onCancelar={() => setEventoAConfirmar(null)}
        onConfirmar={confirmarAccionInscripcion}
      />

      <Modal visible={modalVisible} transparent={true} animationType="fade">
        <View style={estilos.fondoModal}>
          <View style={estilos.cajaModal}>
            <Text style={estilos.tituloModal}>¿Eliminar Taller?</Text>
            <Text style={estilos.textoModal}>
              Esta acción eliminará el taller permanentemente de la plataforma.
            </Text>
            <View style={estilos.botonesModal}>
              <BotonAccion
                titulo="Cancelar"
                variante="secondary"
                onPress={() => setModalVisible(false)}
                estiloPersonalizado={{ marginRight: 10 }}
              />
              <BotonAccion
                titulo="Eliminar"
                variante="danger"
                onPress={ejecutarEliminacion}
              />
            </View>
          </View>
        </View>
      </Modal>

      <BannerNotificacion
        visible={banner.visible}
        titulo={banner.titulo}
        mensaje={banner.mensaje}
        tipo={banner.tipo}
        textoAccion={banner.eventoId ? 'Ver' : null}
        onPressAccion={
          banner.eventoId
            ? () => {
                const idDestino = banner.eventoId;
                setBanner((prev) => ({ ...prev, visible: false }));
                navigation.navigate('DetalleEvento', { id: idDestino });
              }
            : null
        }
        onOcultar={() => setBanner((prev) => ({ ...prev, visible: false }))}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    flex: 1,
    backgroundColor: '#F5EFEB',
    padding: 16,
  },
  barraSuperior: {
    marginBottom: 4,
  },
  contenedorFiltros: {
    flexDirection: 'row',
    marginBottom: 14,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#2C8C99',
  },
  filtro: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  filtroActivo: {
    backgroundColor: '#2C8C99',
  },
  textoFiltro: {
    color: '#2C8C99',
    fontWeight: 'bold',
    fontSize: 13,
  },
  textoFiltroActivo: {
    color: '#FFFFFF',
  },
  textoVacio: {
    textAlign: 'center',
    marginTop: 30,
    fontSize: 15,
    color: '#5F6B7A',
  },
  fondoModal: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cajaModal: {
    backgroundColor: '#FFFFFF',
    padding: 24,
    borderRadius: 12,
    width: '85%',
  },
  tituloModal: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  textoModal: {
    fontSize: 15,
    color: '#5F6B7A',
    marginBottom: 20,
  },
  botonesModal: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
});