import React, { useState, useContext } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { EventoContext } from '../context/EventoContext';
import { colors } from '../theme';

export default function PantallaRegistro({ navigation }) {
  const { registrarUsuario } = useContext(EventoContext);
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [confirmarPassword, setConfirmarPassword] = useState('');
  const [cargando, setCargando] = useState(false);

  const manejarRegistro = async () => {
    if (!nombre.trim() || !correo.trim() || !password.trim() || !confirmarPassword.trim()) {
      Alert.alert('Error', 'Todos los campos son obligatorios.');
      return;
    }

    if (!correo.includes('@')) {
      Alert.alert('Correo inválido', 'Por favor ingresa un correo electrónico válido.');
      return;
    }

    if (password.trim().length < 6) {
      Alert.alert('Contraseña muy corta', 'La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    if (password !== confirmarPassword) {
      Alert.alert('Error', 'Las contraseñas no coinciden.');
      return;
    }

    setCargando(true);
    try {
      const resultado = await registrarUsuario({
        nombre: nombre.trim(),
        correo: correo.trim().toLowerCase(),
        password: password.trim(),
        rol: 'usuario',
      });

      if (!resultado.exito) {
        Alert.alert('No se pudo registrar', resultado.mensaje);
      } else {
        Alert.alert('¡Registro exitoso!', 'Bienvenido a Kipus.');
      }
    } finally {
      setCargando(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={estilos.contenedor}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={estilos.scroll}>
        <View style={estilos.cajaRegistro}>
          <Text style={estilos.titulo}>Crear Cuenta</Text>
          <Text style={estilos.subtitulo}>Únete a la comunidad cultural de Kipus</Text>

          <Text style={estilos.etiqueta}>Nombre Completo</Text>
          <TextInput
            style={estilos.input}
            placeholder="Ej: María Gómez"
            placeholderTextColor={colors.placeholder}
            editable={!cargando}
            value={nombre}
            onChangeText={setNombre}
          />

          <Text style={estilos.etiqueta}>Correo Electrónico</Text>
          <TextInput
            style={estilos.input}
            placeholder="ejemplo@kipus.com"
            placeholderTextColor={colors.placeholder}
            keyboardType="email-address"
            autoCapitalize="none"
            editable={!cargando}
            value={correo}
            onChangeText={setCorreo}
          />

          <Text style={estilos.etiqueta}>Contraseña (mínimo 6 caracteres)</Text>
          <TextInput
            style={estilos.input}
            placeholder="••••••••"
            placeholderTextColor={colors.placeholder}
            secureTextEntry
            editable={!cargando}
            value={password}
            onChangeText={setPassword}
          />

          <Text style={estilos.etiqueta}>Confirmar Contraseña</Text>
          <TextInput
            style={estilos.input}
            placeholder="••••••••"
            placeholderTextColor={colors.placeholder}
            secureTextEntry
            editable={!cargando}
            value={confirmarPassword}
            onChangeText={setConfirmarPassword}
          />

          <TouchableOpacity
            style={[estilos.botonPrincipal, cargando && estilos.botonDeshabilitado]}
            onPress={manejarRegistro}
            disabled={cargando}
            activeOpacity={0.85}
          >
            {cargando ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={estilos.textoBotonPrincipal}>Registrarse y Entrar</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={estilos.enlaceVolver}
            onPress={() => navigation.goBack()}
            disabled={cargando}
          >
            <Text style={estilos.textoEnlace}>
              ¿Ya tienes cuenta?{' '}
              <Text style={{ fontWeight: 'bold', color: colors.primary }}>Inicia sesión</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  cajaRegistro: {
    backgroundColor: colors.surface,
    padding: 25,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  titulo: {
    fontSize: 24,
    fontWeight: '900',
    color: colors.text,
    textAlign: 'center',
  },
  subtitulo: {
    fontSize: 13,
    color: colors.muted,
    textAlign: 'center',
    marginBottom: 20,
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
    padding: 12,
    marginBottom: 14,
    fontSize: 15,
    backgroundColor: colors.surfaceAlt,
    color: colors.text,
  },
  botonPrincipal: {
    backgroundColor: colors.institutional,
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 5,
  },
  botonDeshabilitado: {
    opacity: 0.7,
  },
  textoBotonPrincipal: {
    color: colors.white,
    fontWeight: 'bold',
    fontSize: 16,
  },
  enlaceVolver: {
    marginTop: 18,
    alignItems: 'center',
  },
  textoEnlace: {
    fontSize: 14,
    color: colors.muted,
  },
});