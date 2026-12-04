import React, { useState, useEffect } from 'react';
import './Bitacora.css';

export default function Bitacora() {
  const [imagen, setImagen] = useState(null);
  const [preview, setPreview] = useState(null);
  const [cargandoIA, setCargandoIA] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [cargandoTabla, setCargandoTabla] = useState(false);
  const [registros, setRegistros] = useState([]);

  // Filtros de visualización en tiempo real
  const [filtroAnimal, setFiltroAnimal] = useState('');
  const [filtroTipo, setFiltroTipo] = useState('TODOS');

  const [formData, setFormData] = useState({
    tipoRegistro: 'CLINICO',
    nombreAnimal: '',
    identificacionAnimal: '',
    fecha: '',
    diagnosticoOConcepto: '',
    tratamientoOAccion: '',
    productoUtilizado: '',
    cantidadConsumida: '',
    unidadMedida: '',
    responsable: '',
    observaciones: ''
  });

  const obtenerHistorial = async () => {
    setCargandoTabla(true);
    const token = localStorage.getItem('token');
    try {
      const response = await fetch('http://localhost:8080/api/historial-clinico', {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      });
      if (response.ok) {
        const data = await response.json();
        setRegistros(Array.isArray(data) ? data.slice().reverse() : []);
      }
    } catch (error) {
      console.error('Error al cargar historial desde BD:', error);
    } finally {
      setCargandoTabla(false);
    }
  };

  useEffect(() => {
    obtenerHistorial();
  }, []);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImagen(file);
      setPreview(URL.createObjectURL(file));
    }
  };

  const handleAnalizarIA = async () => {
    if (!imagen) {
      alert('Por favor selecciona una foto de la bitácora primero.');
      return;
    }

    setCargandoIA(true);
    const dataToSend = new FormData();
    dataToSend.append('foto', imagen);
    const token = localStorage.getItem('token');

    try {
      const response = await fetch('http://localhost:8080/api/ia/procesar-bitacora', {
        method: 'POST',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: dataToSend
      });

      if (!response.ok) {
        throw new Error(`Error del servidor (${response.status})`);
      }

      const data = await response.json();

      setFormData({
        tipoRegistro: data.tipoRegistro || 'CLINICO',
        nombreAnimal: data.nombreAnimal || '',
        identificacionAnimal: data.identificacionAnimal || '',
        fecha: data.fecha || '',
        diagnosticoOConcepto: data.diagnosticoOConcepto || data.diagnosticoConcepto || '',
        tratamientoOAccion: data.tratamientoOAccion || data.tratamientoAccion || '',
        productoUtilizado: data.productoUtilizado || '',
        cantidadConsumida: data.cantidadConsumida ?? '',
        unidadMedida: data.unidadMedida || '',
        responsable: data.responsable || '',
        observaciones: data.observaciones || ''
      });
    } catch (error) {
      console.error('Error al analizar bitácora con IA:', error);
      alert('No se pudo analizar la imagen. Verifica que el backend esté activo y tu sesión vigente.');
    } finally {
      setCargandoIA(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmitFinal = async (e) => {
    e.preventDefault();
    if (!formData.nombreAnimal || !formData.fecha) {
      alert('El nombre del animal y la fecha son obligatorios.');
      return;
    }

    setGuardando(true);
    const token = localStorage.getItem('token');

    const payload = {
      ...formData,
      idMicrochip: formData.identificacionAnimal,
      diagnosticoConcepto: formData.diagnosticoOConcepto,
      tratamientoAccion: formData.tratamientoOAccion
    };

    try {
      const response = await fetch('http://localhost:8080/api/historial-clinico', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error(`Error al guardar (${response.status})`);
      }

      alert(`¡Registro guardado exitosamente en la base de datos para ${formData.nombreAnimal}!`);

      setFormData({
        tipoRegistro: 'CLINICO',
        nombreAnimal: '',
        identificacionAnimal: '',
        fecha: '',
        diagnosticoOConcepto: '',
        tratamientoOAccion: '',
        productoUtilizado: '',
        cantidadConsumida: '',
        unidadMedida: '',
        responsable: '',
        observaciones: ''
      });
      setImagen(null);
      setPreview(null);
      obtenerHistorial();
    } catch (error) {
      console.error('Error al guardar en BD:', error);
      alert('Hubo un error al guardar el registro. Verifica que el ejemplar exista en la base de datos.');
    } finally {
      setGuardando(false);
    }
  };

  // Extrae el tipo de bitácora guardado en observaciones ("Tipo: PLAN_SANITARIO | ...")
  const extraerTipo = (observaciones) => {
    if (!observaciones) return 'CLINICO';
    const match = observaciones.match(/Tipo:\s*([A-Z_]+)/);
    return match ? match[1] : 'CLINICO';
  };

  const estiloBadge = (tipo) => {
    const colores = {
      ALIMENTACION: { backgroundColor: '#FEF3C7', color: '#92400E' },
      PLAN_SANITARIO: { backgroundColor: '#DBEAFE', color: '#1E40AF' },
      CLINICO: { backgroundColor: '#FEE2E2', color: '#991B1B' },
      SERVICIO_REPRODUCTIVO: { backgroundColor: '#F3E8FF', color: '#6B21A8' }
    };
    return {
      padding: '4px 10px',
      borderRadius: '9999px',
      fontSize: '0.75rem',
      fontWeight: '700',
      display: 'inline-block',
      ...(colores[tipo] || { backgroundColor: '#E5E7EB', color: '#374151' })
    };
  };

  const registrosFiltrados = registros.filter((reg) => {
    const nombre = (reg.animal?.nombre || '').toLowerCase();
    const coincideAnimal = nombre.includes(filtroAnimal.trim().toLowerCase());
    const tipoReg = extraerTipo(reg.observaciones);
    const coincideTipo = filtroTipo === 'TODOS' || tipoReg === filtroTipo;
    return coincideAnimal && coincideTipo;
  });

  return (
    <div className="bitacora-container">
      <div className="bitacora-header">
        <div>
          <h2>Digitalización y Bitácora de Campo (IA)</h2>
          <p className="bitacora-subtitle">
            Escanea bitácoras manuscritas con Gemini AI o registra novedades operativas y clínicas en SENA La Salada.
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: '20px', marginBottom: '24px' }}>
        {/* PANEL IZQUIERDO: Carga y escaneo con IA */}
        <div className="form-card" style={{ marginBottom: 0 }}>
          <h3>1. Captura de Bitácora Manuscrita</h3>
          <input
            type="file"
            accept="image/*"
            onChange={handleImageChange}
            style={{ marginBottom: '12px', width: '100%' }}
          />

          {preview ? (
            <div style={{
              width: '100%',
              height: '290px',
              borderRadius: '8px',
              overflow: 'hidden',
              backgroundColor: '#F3F4F6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '16px'
            }}>
              <img src={preview} alt="Vista previa bitácora" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
            </div>
          ) : (
            <div style={{
              height: '240px',
              border: '2px dashed #CBD5E0',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#6B7280',
              marginBottom: '16px',
              padding: '16px',
              textAlign: 'center'
            }}>
              Selecciona o toma una foto de la bitácora de campo
            </div>
          )}

          <button
            type="button"
            onClick={handleAnalizarIA}
            disabled={cargandoIA || !imagen}
            className="btn-guardar"
            style={{
              width: '100%',
              backgroundColor: cargandoIA || !imagen ? '#9CA3AF' : '#2563EB',
              cursor: cargandoIA || !imagen ? 'not-allowed' : 'pointer'
            }}
          >
            {cargandoIA ? 'Analizando manuscrito con IA...' : 'Procesar Bitácora con IA'}
          </button>
        </div>

        {/* PANEL DERECHO: Verificación y guardado */}
        <div className="form-card" style={{ marginBottom: 0 }}>
          <h3>2. Verificación y Registro en Base de Datos</h3>
          <form onSubmit={handleSubmitFinal} className="bitacora-form">
            <div className="form-group">
              <label>Tipo de Registro</label>
              <select name="tipoRegistro" value={formData.tipoRegistro} onChange={handleChange}>
                <option value="CLINICO">CLINICO</option>
                <option value="PLAN_SANITARIO">PLAN_SANITARIO</option>
                <option value="ALIMENTACION">ALIMENTACION</option>
                <option value="SERVICIO_REPRODUCTIVO">SERVICIO_REPRODUCTIVO</option>
              </select>
            </div>

            <div className="form-group">
              <label>Nombre del Ejemplar *</label>
              <input
                type="text"
                name="nombreAnimal"
                placeholder="Ej. Zeus o Ronnie"
                value={formData.nombreAnimal}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label>ID / Microchip</label>
              <input
                type="text"
                name="identificacionAnimal"
                placeholder="Opcional"
                value={formData.identificacionAnimal}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label>Fecha (YYYY-MM-DD) *</label>
              <input
                type="text"
                name="fecha"
                placeholder="2026-12-03"
                value={formData.fecha}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label>Responsable</label>
              <input
                type="text"
                name="responsable"
                placeholder="Nombre del operario o veterinario"
                value={formData.responsable}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label>Producto / Insumo Utilizado</label>
              <input
                type="text"
                name="productoUtilizado"
                placeholder="Ej. Ivermectina 1%"
                value={formData.productoUtilizado}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label>Cantidad Consumida</label>
              <input
                type="number"
                step="0.01"
                name="cantidadConsumida"
                placeholder="0"
                value={formData.cantidadConsumida}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label>Unidad de Medida</label>
              <input
                type="text"
                name="unidadMedida"
                placeholder="ml, Kilos, dosis..."
                value={formData.unidadMedida}
                onChange={handleChange}
              />
            </div>

            <div className="form-group full-width">
              <label>Diagnóstico / Concepto</label>
              <input
                type="text"
                name="diagnosticoOConcepto"
                value={formData.diagnosticoOConcepto}
                onChange={handleChange}
              />
            </div>

            <div className="form-group full-width">
              <label>Tratamiento / Acción Realizada</label>
              <input
                type="text"
                name="tratamientoOAccion"
                value={formData.tratamientoOAccion}
                onChange={handleChange}
              />
            </div>

            <div className="form-actions full-width">
              <button type="submit" className="btn-guardar" disabled={guardando} style={{ width: '100%' }}>
                {guardando ? 'Guardando en MySQL...' : 'Aprobar y Registrar en Base de Datos'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* TABLA DE REGISTROS REALES DESDE MYSQL CON FILTROS */}
      <div className="table-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
          <div>
            <h3 style={{ margin: 0 }}>Historial de Bitácoras Registradas ({registrosFiltrados.length})</h3>
            <span style={{ fontSize: '0.85rem', color: '#6B7280' }}>
              Sincronizado en tiempo real con MySQL
            </span>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <input
              type="text"
              placeholder="Buscar ejemplar (ej. Ronnie)..."
              value={filtroAnimal}
              onChange={(e) => setFiltroAnimal(e.target.value)}
              style={{ padding: '8px 12px', borderRadius: '6px', border: '1px solid #CBD5E0', fontSize: '0.9rem' }}
            />

            <select
              value={filtroTipo}
              onChange={(e) => setFiltroTipo(e.target.value)}
              style={{ padding: '8px 12px', borderRadius: '6px', border: '1px solid #CBD5E0', fontSize: '0.9rem' }}
            >
              <option value="TODOS">Todos los tipos</option>
              <option value="CLINICO">CLINICO</option>
              <option value="PLAN_SANITARIO">PLAN_SANITARIO</option>
              <option value="ALIMENTACION">ALIMENTACION</option>
              <option value="SERVICIO_REPRODUCTIVO">SERVICIO_REPRODUCTIVO</option>
            </select>

            <button
              type="button"
              onClick={obtenerHistorial}
              disabled={cargandoTabla}
              style={{
                padding: '8px 14px',
                borderRadius: '6px',
                border: '1px solid #CBD5E0',
                backgroundColor: '#F9FAFB',
                cursor: 'pointer',
                fontWeight: '600',
                fontSize: '0.85rem'
              }}
            >
              {cargandoTabla ? 'Cargando...' : 'Actualizar'}
            </button>
          </div>
        </div>

        <div className="table-responsive">
          <table className="bitacora-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Categoría</th>
                <th>Ejemplar</th>
                <th>Diagnóstico / Concepto</th>
                <th>Tratamiento / Acción</th>
                <th>Insumo Descontado</th>
                <th>Responsable</th>
              </tr>
            </thead>
            <tbody>
              {registrosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '20px', color: '#6B7280' }}>
                    {cargandoTabla ? 'Cargando bitácoras...' : 'No hay bitácoras que coincidan con el filtro.'}
                  </td>
                </tr>
              ) : (
                registrosFiltrados.map((reg) => {
                  const tipo = extraerTipo(reg.observaciones);
                  return (
                    <tr key={reg.idHistorial}>
                      <td className="col-fecha">{reg.fechaAtencion}</td>
                      <td>
                        <span style={estiloBadge(tipo)}>{tipo}</span>
                      </td>
                      <td className="col-responsable">{reg.animal?.nombre || 'N/A'}</td>
                      <td>{reg.diagnosticoNovedad}</td>
                      <td>{reg.tratamiento || '-'}</td>
                      <td>
                        {reg.insumoUtilizado
                          ? `${reg.insumoUtilizado.nombre} (-${reg.cantidadConsumida} ${reg.insumoUtilizado.unidadMedida || ''})`
                          : 'Sin consumo'}
                      </td>
                      <td>{reg.responsable || '-'}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}