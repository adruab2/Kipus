import React, { createContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../services/supabase';
import { logger } from '../utils/logger';

export const EventoContext = createContext();

const CACHE_EVENTOS_KEY = '@kipus_cache_eventos_v4';

export const EventoProvider = ({ children }) => {
  const [eventos, setEventos] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [usuarioActual, setUsuarioActual] = useState(null);
  const [cargandoInicial, setCargandoInicial] = useState(true);
  const [eventosReportados, setEventosReportados] = useState([]);

  const mapearEventoDesdeBD = (fila) => ({
    id: fila.id,
    titulo: fila.titulo,
    fecha: fila.fecha,
    categoria: fila.categoria,
    imagen: fila.imagen || 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800',
    acercaDe: fila.acerca_de || '',
    consejo: fila.consejo || '',
    secciones: Array.isArray(fila.secciones) ? fila.secciones : [],
    ubicacionNombre: fila.ubicacion_nombre || '',
    latitud: fila.latitud ?? null,
    longitud: fila.longitud ?? null,
    creadoPor: fila.creado_por || null,
    reportes: fila.reportes ?? 0,
    oculto: Boolean(fila.oculto),
  });

  const cargarEventos = useCallback(async () => {
    try {
      const data = await logger.medirOperacion('EVENTOS', 'Cargar catálogo desde Supabase', async () => {
        const { data: filas, error } = await supabase
          .from('eventos')
          .select('*')
          .order('creado_en', { ascending: false });

        if (error) throw error;
        return filas || [];
      });

      const mapeados = data.map(mapearEventoDesdeBD);
      setEventos(mapeados);
      await AsyncStorage.setItem(CACHE_EVENTOS_KEY, JSON.stringify(mapeados));
    } catch (error) {
      logger.warn('EVENTOS', 'Usando caché local por fallo de red', error?.message);
      const cache = await AsyncStorage.getItem(CACHE_EVENTOS_KEY);
      if (cache) setEventos(JSON.parse(cache));
    }
  }, []);

  const cargarPerfilYDatosUsuario = useCallback(async (authUser) => {
    if (!authUser) {
      setUsuarioActual(null);
      setUsuarios([]);
      return null;
    }

    const perfilCompleto = await logger.medirOperacion('AUTH', 'Cargar perfil e inscripciones', async () => {
      let { data: perfil, error: errPerfil } = await supabase
        .from('perfiles')
        .select('*')
        .eq('id', authUser.id)
        .single();

      if (errPerfil || !perfil) {
        const rolDefecto = authUser.email?.toLowerCase() === 'admin@kipus.com' ? 'admin' : 'usuario';
        const { data: nuevoPerfil, error: errInsert } = await supabase
          .from('perfiles')
          .upsert({
            id: authUser.id,
            nombre: authUser.user_metadata?.nombre || authUser.email.split('@')[0],
            correo: authUser.email.toLowerCase(),
            rol: rolDefecto,
          })
          .select()
          .single();

        if (errInsert) throw errInsert;
        perfil = nuevoPerfil;
      }

      const { data: misInsc, error: errInsc } = await supabase
        .from('inscripciones')
        .select('evento_id')
        .eq('usuario_id', authUser.id);

      if (errInsc) throw errInsc;

      return {
        id: perfil.id,
        nombre: perfil.nombre,
        correo: perfil.correo,
        rol: perfil.rol,
        inscripciones: (misInsc || []).map((i) => i.evento_id),
      };
    });

    setUsuarioActual(perfilCompleto);

    if (perfilCompleto.rol === 'admin') {
      const { data: listaPerfiles } = await supabase
        .from('perfiles')
        .select('*, inscripciones(evento_id)')
        .order('creado_en', { ascending: true });

      if (listaPerfiles) {
        setUsuarios(
          listaPerfiles.map((u) => ({
            id: u.id,
            nombre: u.nombre,
            correo: u.correo,
            rol: u.rol,
            inscripciones: (u.inscripciones || []).map((i) => i.evento_id),
          }))
        );
      }
    }

    return perfilCompleto;
  }, []);

  useEffect(() => {
    let montado = true;

    const timeoutSeguro = setTimeout(() => {
      if (montado) setCargandoInicial(false);
    }, 4000);

    const inicializarSesion = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user && montado) {
          await cargarPerfilYDatosUsuario(session.user);
          await cargarEventos();
        }
      } catch (error) {
        logger.error('AUTH', 'Error al restaurar sesión JWT', error?.message);
      } finally {
        clearTimeout(timeoutSeguro);
        if (montado) setCargandoInicial(false);
      }
    };

    inicializarSesion();

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!montado) return;
      if (event === 'SIGNED_OUT') {
        setUsuarioActual(null);
        setUsuarios([]);
        setEventosReportados([]);
      } else if (session?.user && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED')) {
        setTimeout(async () => {
          if (!montado) return;
          try {
            await cargarPerfilYDatosUsuario(session.user);
            await cargarEventos();
          } catch (err) {
            logger.error('AUTH', 'Error cargando datos tras cambio de sesión', err?.message);
          }
        }, 0);
      }
    });

    return () => {
      montado = false;
      clearTimeout(timeoutSeguro);
      authListener?.subscription?.unsubscribe();
    };
  }, [cargarEventos, cargarPerfilYDatosUsuario]);

  // --- AUTENTICACIÓN JWT ---
  const iniciarSesion = async (correo, password) => {
    try {
      const data = await logger.medirOperacion('AUTH', 'Login con JWT', async () => {
        const { data: authData, error } = await supabase.auth.signInWithPassword({
          email: correo.trim().toLowerCase(),
          password,
        });
        if (error) throw error;
        return authData;
      });

      const perfil = await cargarPerfilYDatosUsuario(data.user);
      await cargarEventos();
      return { exito: true, usuario: perfil };
    } catch (error) {
      const msg = error?.message?.includes('Invalid login credentials')
        ? 'Correo o contraseña incorrectos.'
        : error?.message || 'No se pudo iniciar sesión.';
      return { exito: false, mensaje: msg };
    }
  };

  const registrarUsuario = async ({ nombre, correo, password, rol = 'usuario' }) => {
    try {
      const correoLimpio = correo.trim().toLowerCase();
      const rolFinal = rol === 'admin' ? 'admin' : 'usuario';

      const { data, error } = await supabase.auth.signUp({
        email: correoLimpio,
        password,
        options: {
          data: {
            nombre: nombre.trim(),
            rol: rolFinal,
          },
        },
      });

      if (error) throw error;
      if (!data.user) throw new Error('No se recibió respuesta del servidor.');

      if (data.session) {
        await cargarPerfilYDatosUsuario(data.user);
        await cargarEventos();
      }

      return { exito: true };
    } catch (error) {
      const msg = error?.message?.includes('already registered')
        ? 'Ya existe una cuenta registrada con este correo.'
        : error?.message || 'Error al registrar usuario.';
      return { exito: false, mensaje: msg };
    }
  };

  const cerrarSesion = async () => {
    await supabase.auth.signOut();
    setUsuarioActual(null);
    setUsuarios([]);
    setEventosReportados([]);
  };

  // --- CRUD EVENTOS EN SUPABASE ---
  const agregarEvento = async (nuevoEvento) => {
    const payload = {
      titulo: nuevoEvento.titulo,
      fecha: nuevoEvento.fecha,
      categoria: nuevoEvento.categoria,
      imagen: nuevoEvento.imagen,
      acerca_de: nuevoEvento.acercaDe || '',
      consejo: nuevoEvento.consejo || '',
      secciones: nuevoEvento.secciones || [],
      ubicacion_nombre: nuevoEvento.ubicacionNombre || null,
      latitud: nuevoEvento.latitud ?? null,
      longitud: nuevoEvento.longitud ?? null,
      creado_por: usuarioActual?.id || null,
      reportes: 0,
      oculto: false,
    };

    const { data, error } = await supabase
      .from('eventos')
      .insert(payload)
      .select()
      .single();

    if (error) {
      logger.error('EVENTOS', 'Error al crear evento', error.message);
      throw error;
    }

    const creado = mapearEventoDesdeBD(data);
    setEventos((prev) => [creado, ...prev]);
    return creado;
  };

  const editarEvento = async (id, datosActualizados) => {
    const payload = {
      titulo: datosActualizados.titulo,
      fecha: datosActualizados.fecha,
      categoria: datosActualizados.categoria,
      imagen: datosActualizados.imagen,
      acerca_de: datosActualizados.acercaDe || '',
      consejo: datosActualizados.consejo || '',
      secciones: datosActualizados.secciones || [],
      ubicacion_nombre: datosActualizados.ubicacionNombre || null,
      latitud: datosActualizados.latitud ?? null,
      longitud: datosActualizados.longitud ?? null,
    };

    const { data, error } = await supabase
      .from('eventos')
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      logger.error('EVENTOS', 'Error al editar evento', error.message);
      throw error;
    }

    const actualizado = mapearEventoDesdeBD(data);
    setEventos((prev) => prev.map((ev) => (ev.id === id ? actualizado : ev)));
    return actualizado;
  };

  const eliminarEvento = async (id) => {
    const { error } = await supabase.from('eventos').delete().eq('id', id);
    if (error) {
      logger.error('EVENTOS', 'Error al eliminar evento', error.message);
      throw error;
    }
    setEventos((prev) => prev.filter((ev) => ev.id !== id));
  };

  // --- MODERACIÓN COMUNITARIA (REPORTES Y RESTAURACIÓN) ---
  const reportarEvento = async (idEvento) => {
    const claveReporte = `${usuarioActual?.id || 'anon'}_${idEvento}`;
    if (eventosReportados.includes(claveReporte)) {
      return { yaReportado: true };
    }

    const { data, error } = await supabase.rpc('reportar_evento', {
      p_evento_id: idEvento,
    });

    if (error) {
      logger.error('MODERACION', 'Error al reportar evento', error.message);
      throw error;
    }

    const filaActualizada = Array.isArray(data) ? data[0] : data;
    if (!filaActualizada) {
      throw new Error('No se encontró el taller para registrar el reporte.');
    }

    const actualizado = mapearEventoDesdeBD(filaActualizada);
    setEventos((prev) => prev.map((ev) => (ev.id === idEvento ? actualizado : ev)));
    setEventosReportados((prev) => [...prev, claveReporte]);

    return {
      yaReportado: false,
      oculto: actualizado.oculto,
      reportes: actualizado.reportes,
    };
  };

  const restaurarEvento = async (idEvento) => {
    const { data, error } = await supabase
      .from('eventos')
      .update({
        reportes: 0,
        oculto: false,
      })
      .eq('id', idEvento)
      .select()
      .single();

    if (error) {
      logger.error('MODERACION', 'Error al restaurar evento', error.message);
      throw error;
    }

    const actualizado = mapearEventoDesdeBD(data);
    setEventos((prev) => prev.map((ev) => (ev.id === idEvento ? actualizado : ev)));
    return actualizado;
  };

  // --- INSCRIPCIONES EN SUPABASE ---
  const alternarInscripcion = async (idEvento) => {
    if (!usuarioActual) return { inscrito: false };

    const yaInscrito = usuarioActual.inscripciones.includes(idEvento);

    if (yaInscrito) {
      const { error } = await supabase
        .from('inscripciones')
        .delete()
        .eq('usuario_id', usuarioActual.id)
        .eq('evento_id', idEvento);

      if (error) throw error;

      setUsuarioActual((prev) => ({
        ...prev,
        inscripciones: prev.inscripciones.filter((id) => id !== idEvento),
      }));
      return { inscrito: false };
    } else {
      const { error } = await supabase
        .from('inscripciones')
        .insert({ usuario_id: usuarioActual.id, evento_id: idEvento });

      if (error) throw error;

      setUsuarioActual((prev) => ({
        ...prev,
        inscripciones: [...prev.inscripciones, idEvento],
      }));
      return { inscrito: true };
    }
  };

  // --- GESTIÓN DE USUARIOS (ADMIN) ---
  const editarUsuarioAdmin = async (idUsuario, datosNuevos) => {
    const { error } = await supabase
      .from('perfiles')
      .update({
        nombre: datosNuevos.nombre,
        rol: datosNuevos.rol,
      })
      .eq('id', idUsuario);

    if (error) throw error;

    setUsuarios((prev) =>
      prev.map((u) =>
        u.id === idUsuario ? { ...u, nombre: datosNuevos.nombre, rol: datosNuevos.rol } : u
      )
    );

    if (usuarioActual?.id === idUsuario) {
      setUsuarioActual((prev) => ({
        ...prev,
        nombre: datosNuevos.nombre,
        rol: datosNuevos.rol,
      }));
    }
  };

  const eliminarUsuarioAdmin = async (idUsuario) => {
    const { error } = await supabase.from('perfiles').delete().eq('id', idUsuario);
    if (error) throw error;
    setUsuarios((prev) => prev.filter((u) => u.id !== idUsuario));
  };

  return (
    <EventoContext.Provider
      value={{
        eventos,
        usuarios,
        usuarioActual,
        cargandoInicial,
        setUsuarioActual,
        iniciarSesion,
        registrarUsuario,
        cerrarSesion,
        cargarEventos,
        agregarEvento,
        editarEvento,
        eliminarEvento,
        reportarEvento,
        restaurarEvento,
        alternarInscripcion,
        editarUsuarioAdmin,
        eliminarUsuarioAdmin,
      }}
    >
      {children}
    </EventoContext.Provider>
  );
};