import React, { useState, useContext } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { EventoContext } from '../context/EventoContext';
import BotonAccion from '../components/BotonAccion';
import { colors } from '../theme';

export default function PantallaGestionUsuarios() {
  const {
    usuarios,
    usuarioActual,
    editarUsuarioAdmin,
    eliminarUsuarioAdmin,
  } = useContext(EventoContext);

  const [modalVisible, setModalVisible] = useState(false);
  const [usuarioEditando, setUsuarioEditando] = useState(null);
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [rol, setRol] = useState('usuario');
  const [guardando, setGuardando] = useState(false);

  const abrirModalEditar = (usuario) => {
    setUsuarioEditando(usuario);
    setNombre(usuario.nombre || '');
    setCorreo(usuario.correo || '');
    setRol(usuario.rol || 'usuario');
    setModalVisible(true);
  };

  const guardarUsuario = async () => {
    if (!nombre.trim()) {
      Alert.alert('Error', 'El nombre es obligatorio.');
      return;
    }

    if (!usuarioEditando) return;

    setGuardando(true);
    try {
      await editarUsuarioAdmin(usuarioEditando.id, {
        nombre: nombre.trim(),
        rol,
      });
      setModalVisible(false);
    } catch (error) {
      Alert.alert('Error', error?.message || 'No se pudo actualizar el usuario.');
    } finally {
      setGuardando(false);
    }
  };

  const confirmarEliminar = (usuario) => {
    if (usuario.id === usuarioActual?.id) {
      Alert.alert('Acción no permitida', 'No puedes eliminar tu propia cuenta activa.');
      return;
    }

    Alert.alert(
      'Eliminar Usuario',
      `¿Estás seguro de eliminar a ${usuario.nombre}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await eliminarUsuarioAdmin(usuario.id);
            } catch (error) {
              Alert.alert('Error', error?.message || 'No se pudo eliminar el usuario.');
            }
          },
        },
      ]
    );
  };

  const renderUsuario = ({ item }) => {
    const esAdmin = item.rol === 'admin';
    return (
      <View style={estilos.tarjeta}>
        <View style={estilos.infoUsuario}>
          <View style={estilos.filaSuperior}>
            <Text style={estilos.nombre}>{item.nombre}</Text>
            <View style={[estilos.badgeRol, esAdmin ? estilos.badgeAdmin : estilos.badgeUsuario]}>
              <Text style={[estilos.textoRol, esAdmin ? estilos.textoRolAdmin : estilos.textoRolUsuario]}>
                {item.rol.toUpperCase()}
              </Text>
            </View>
          </View>
          <Text style={estilos.correo}>{item.correo}</Text>
          <Text style={estilos.inscripciones}>
            Talleres inscritos: {item.inscripciones?.length || 0}
          </Text>
        </View>

        <View style={estilos.acciones}>
          <TouchableOpacity
            style={estilos.botonEditar}
            onPress={() => abrirModalEditar(item)}
          >
            <Text style={estilos.textoEditar}>Editar</Text>
          </TouchableOpacity>
          {item.id !== usuarioActual?.id && (
            <TouchableOpacity
              style={estilos.botonEliminar}
              onPress={() => confirmarEliminar(item)}
            >
              <Text style={estilos.textoEliminar}>Eliminar</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={estilos.contenedor}>
      <View style={estilos.encabezado}>
        <Text style={estilos.titulo}>Usuarios Registrados ({usuarios.length})</Text>
        <Text style={estilos.subtitulo}>
          Los nuevos usuarios se registran desde la pantalla pública; aquí puedes editar su nombre o rol.
        </Text>
      </View>

      <FlatList
        data={usuarios}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderUsuario}
        contentContainerStyle={estilos.lista}
      />

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={estilos.fondoModal}>
          <View style={estilos.cajaModal}>
            <Text style={estilos.tituloModal}>Editar Usuario</Text>

            <Text style={estilos.etiqueta}>Nombre Completo</Text>
            <TextInput
              style={estilos.input}
              value={nombre}
              onChangeText={setNombre}
              placeholder="Nombre completo"
              placeholderTextColor={colors.placeholder}
              editable={!guardando}
            />

            <Text style={estilos.etiqueta}>Correo Electrónico (solo lectura)</Text>
            <TextInput
              style={[estilos.input, estilos.inputBloqueado]}
              value={correo}
              editable={false}
            />

            <Text style={estilos.etiqueta}>Rol del Sistema</Text>
            <View style={estilos.filaRoles}>
              <TouchableOpacity
                style={[estilos.opcionRol, rol === 'usuario' && estilos.rolActivo]}
                onPress={() => setRol('usuario')}
                disabled={guardando}
              >
                <Text style={[estilos.textoOpcionRol, rol === 'usuario' && estilos.textoRolActivo]}>
                  Usuario
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[estilos.opcionRol, rol === 'admin' && estilos.rolActivo]}
                onPress={() => setRol('admin')}
                disabled={guardando}
              >
                <Text style={[estilos.textoOpcionRol, rol === 'admin' && estilos.textoRolActivo]}>
                  Administrador
                </Text>
              </TouchableOpacity>
            </View>

            <View style={estilos.botonesModal}>
              {guardando ? (
                <ActivityIndicator color={colors.primary} style={{ marginVertical: 12 }} />
              ) : (
                <>
                  <BotonAccion
                    titulo="Guardar Cambios"
                    variante="primary"
                    onPress={guardarUsuario}
                  />
                  <BotonAccion
                    titulo="Cancelar"
                    variante="outline"
                    onPress={() => setModalVisible(false)}
                  />
                </>
              )}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    flex: 1,
    backgroundColor: colors.background,
    padding: 16,
  },
  encabezado: {
    marginBottom: 14,
  },
  titulo: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
  },
  subtitulo: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 4,
  },
  lista: {
    paddingBottom: 20,
  },
  tarjeta: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  infoUsuario: {
    marginBottom: 10,
  },
  filaSuperior: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  nombre: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
  },
  badgeRol: {
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  badgeAdmin: {
    backgroundColor: colors.institutionalSoft,
  },
  badgeUsuario: {
    backgroundColor: colors.badgeBg,
  },
  textoRol: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  textoRolAdmin: {
    color: colors.institutional,
  },
  textoRolUsuario: {
    color: colors.badgeText,
  },
  correo: {
    fontSize: 14,
    color: colors.muted,
    marginBottom: 4,
  },
  inscripciones: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '600',
  },
  acciones: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 10,
  },
  botonEditar: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    backgroundColor: colors.primarySoft,
    borderRadius: 6,
  },
  textoEditar: {
    color: colors.primary,
    fontWeight: 'bold',
    fontSize: 13,
  },
  botonEliminar: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    backgroundColor: colors.dangerSoft,
    borderRadius: 6,
  },
  textoEliminar: {
    color: colors.danger,
    fontWeight: 'bold',
    fontSize: 13,
  },
  fondoModal: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  cajaModal: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
  },
  tituloModal: {
    fontSize: 19,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 16,
  },
  etiqueta: {
    fontSize: 13,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
    fontSize: 15,
    backgroundColor: colors.surfaceAlt,
    color: colors.text,
  },
  inputBloqueado: {
    backgroundColor: '#EDF2F7',
    color: colors.muted,
  },
  filaRoles: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  opcionRol: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  rolActivo: {
    backgroundColor: colors.institutional,
    borderColor: colors.institutional,
  },
  textoOpcionRol: {
    fontWeight: 'bold',
    color: colors.muted,
  },
  textoRolActivo: {
    color: colors.white,
  },
  botonesModal: {
    gap: 4,
  },
});