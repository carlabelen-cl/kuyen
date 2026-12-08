import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

export type ReporteClinicoData = {
  generadoEn: string;
  periodoDias: number;
  fechaInicio: string;
  fechaFin: string;
  usuaria: {
    nombre: string;
    diagnosticos: string[];
    medicamentosHabituales: string[];
  };
  resumenGeneral: {
    totalDiasRegistrados: number;
    diasConSangrado: number;
    promedioHorasSueno: number | null;
    diasConActividad: number;
  };
  topSintomas: {
    nombre: string;
    dias: number;
    porcentaje: number;
    esDolor: boolean;
    intensidadPromedio: number | null;
    intensidadMax: number | null;
  }[];
  alimentosConMalestar: {
    etiqueta: string;
    veces: number;
    conMalestar: number;
    tasaMalestar: number;
    sensacionesFrecuentes: string[];
  }[];
  alimentosBienTolerados: {
    etiqueta: string;
    veces: number;
  }[];
  emocionalidad?: {
    emocionesFrecuentes: { nombre: string; dias: number; porcentaje: number }[];
    diasBienestar: number;
    diasCarga: number;
    dolorEnBienestarEmocional: number | null;
    dolorEnCargaEmocional: number | null;
    toleranciaComidaEnBienestar: number | null;
    toleranciaComidaEnCarga: number | null;
  };
  sueno: {
    promedioHorasSueno: number | null;
    dolorTrasPocoSueno: number | null;
    dolorTrasBuenSueno: number | null;
  };
  actividad: {
    diasConEjercicio: number;
    dolorConEjercicio: number | null;
    dolorSinEjercicio: number | null;
  };
  ciclo: {
    diasSangrado: number;
    dolorEnSangrado: number | null;
    dolorFueraSangrado: number | null;
  };
  bitacoraReciente: {
    fecha: string;
    sangrado: string;
    dolores: string[];
    sintomas: string[];
    emociones?: string[];
    suenoHoras: number | null;
    actividad: string[];
    medicamentos: string[];
  }[];
};

const ETIQUETAS_DIAGNOSTICO: Record<string, string> = {
  Endometriosis: 'Endometriosis',
  endometriosis: 'Endometriosis',
  Adenomiosis: 'Adenomiosis',
  adenomiosis: 'Adenomiosis',
  SOMP: 'Síndrome de Ovario Poliquístico (SOP / SOMP)',
  SOP: 'Síndrome de Ovario Poliquístico (SOP)',
  sop: 'Síndrome de Ovario Poliquístico (SOP)',
  Miomas: 'Miomas uterinos',
  miomas: 'Miomas uterinos',
  Dismenorrea: 'Dismenorrea primaria / secundaria',
  dismenorrea: 'Dismenorrea primaria / secundaria',
  TDPM: 'Trastorno Disfórico Premenstrual (TDPM)',
  tdpm: 'Trastorno Disfórico Premenstrual (TDPM)',
  'En estudio': 'En estudio diagnóstico',
  'en-estudio': 'En estudio diagnóstico',
  Ninguno: 'Sin diagnóstico declarado',
  ninguno: 'Sin diagnóstico declarado',
};

const escapar = (txt: string) =>
  String(txt)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

export async function exportarReporteMedicoPDF(
  reporte: ReporteClinicoData,
  modo: 'compartir' | 'imprimir' = 'compartir'
) {
  const fechaEmision = new Date(reporte.generadoEn).toLocaleDateString('es-CL', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const diagnosticosTexto =
    reporte.usuaria.diagnosticos.length > 0
      ? reporte.usuaria.diagnosticos
          .map((d) => ETIQUETAS_DIAGNOSTICO[d] || d)
          .join(', ')
      : 'No especificado';

  const medicamentosTexto =
    reporte.usuaria.medicamentosHabituales.length > 0
      ? reporte.usuaria.medicamentosHabituales.join(', ')
      : 'Ninguno declarado';

  const filasSintomas = reporte.topSintomas.length
    ? reporte.topSintomas
        .map(
          (s) => `
        <tr>
          <td>${escapar(s.nombre)}</td>
          <td>${s.dias} de ${reporte.resumenGeneral.totalDiasRegistrados} días (${s.porcentaje}%)</td>
          <td>${s.esDolor && s.intensidadPromedio !== null ? `${s.intensidadPromedio}/10 (máx. ${s.intensidadMax}/10)` : 'No aplica'}</td>
        </tr>`
        )
        .join('')
    : `<tr><td colspan="3" style="color:#6E5A63;">Sin síntomas registrados en este período.</td></tr>`;

  const filasAlimentos = reporte.alimentosConMalestar.length
    ? reporte.alimentosConMalestar
        .map(
          (a) => `
        <tr>
          <td>${escapar(a.etiqueta)}</td>
          <td>${a.conMalestar} de ${a.veces} comidas (${a.tasaMalestar}%)</td>
          <td>${escapar(a.sensacionesFrecuentes.join(', ') || 'Malestar general')}</td>
        </tr>`
        )
        .join('')
    : `<tr><td colspan="3" style="color:#6E5A63;">No se detectaron alimentos recurrentes asociados a malestar.</td></tr>`;

  const filasBitacora = reporte.bitacoraReciente.length
    ? reporte.bitacoraReciente
        .map(
          (b) => `
        <tr>
          <td><strong>${escapar(b.fecha)}</strong></td>
          <td>${escapar(b.sangrado)}</td>
          <td>${escapar([...b.dolores, ...b.sintomas].join(', ') || '—')}</td>
          <td>${escapar((b.emociones || []).join(', ') || '—')}</td>
          <td>${b.suenoHoras ? `${b.suenoHoras} h` : '—'}</td>
          <td>${escapar(b.medicamentos.join(', ') || '—')}</td>
        </tr>`
        )
        .join('')
    : `<tr><td colspan="6" style="color:#6E5A63;">Sin registros diarios disponibles.</td></tr>`;

  const emo = reporte.emocionalidad;
  const textoEmocionalidad =
    emo && emo.dolorEnBienestarEmocional !== null && emo.dolorEnCargaEmocional !== null
      ? `Dolor promedio de ${emo.dolorEnBienestarEmocional}/10 en días con calma o bienestar emocional frente a ${emo.dolorEnCargaEmocional}/10 en días con sobrecarga emocional.${
          emo.toleranciaComidaEnBienestar !== null && emo.toleranciaComidaEnCarga !== null
            ? ` Tolerancia digestiva sin malestar: ${emo.toleranciaComidaEnBienestar}% en bienestar vs. ${emo.toleranciaComidaEnCarga}% en sobrecarga.`
            : ''
        }`
      : 'Datos emocionales aún en recopilación para comparar bloques.';

  const html = `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #2B1E24;
      margin: 28px;
      font-size: 12px;
      line-height: 1.45;
    }
    .header {
      border-bottom: 2px solid #7A3B58;
      padding-bottom: 12px;
      margin-bottom: 18px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
    }
    .brand {
      font-size: 22px;
      font-weight: 700;
      color: #7A3B58;
      letter-spacing: 0.5px;
    }
    .subtitle {
      font-size: 11px;
      color: #6E5A63;
      margin-top: 2px;
    }
    .meta {
      text-align: right;
      font-size: 11px;
      color: #6E5A63;
    }
    .patient-box {
      background: #F7EFF3;
      border: 1px solid #D9B7C6;
      border-radius: 10px;
      padding: 12px 14px;
      margin-bottom: 18px;
    }
    .patient-box p {
      margin: 3px 0;
    }
    .kpi-grid {
      display: flex;
      gap: 10px;
      margin-bottom: 18px;
    }
    .kpi {
      flex: 1;
      border: 1px solid #E8DDE2;
      border-radius: 8px;
      padding: 10px;
      background: #FFFFFF;
    }
    .kpi-val {
      font-size: 16px;
      font-weight: 700;
      color: #7A3B58;
    }
    .kpi-lbl {
      font-size: 10px;
      color: #6E5A63;
      margin-top: 2px;
    }
    h2 {
      font-size: 14px;
      color: #54243A;
      border-bottom: 1px solid #E8DDE2;
      padding-bottom: 4px;
      margin-top: 18px;
      margin-bottom: 8px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 14px;
      font-size: 11px;
    }
    th {
      background: #F7EFF3;
      color: #54243A;
      text-align: left;
      padding: 7px 8px;
      border: 1px solid #E8DDE2;
    }
    td {
      padding: 6px 8px;
      border: 1px solid #E8DDE2;
      vertical-align: top;
    }
    .notes-box {
      background: #FAF7F8;
      border-left: 3px solid #7A3B58;
      padding: 8px 12px;
      margin-bottom: 14px;
      font-size: 11px;
    }
    .footer {
      margin-top: 22px;
      padding-top: 10px;
      border-top: 1px solid #E8DDE2;
      font-size: 10px;
      color: #6E5A63;
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">Kuyén · Resumen Clínico Personal</div>
      <div class="subtitle">Bitácora de seguimiento sintomático, ciclo menstrual, emocionalidad y hábitos</div>
    </div>
    <div class="meta">
      <div><strong>Fecha de emisión:</strong> ${escapar(fechaEmision)}</div>
      <div><strong>Ventana analizada:</strong> ${escapar(reporte.fechaInicio)} al ${escapar(reporte.fechaFin)}</div>
    </div>
  </div>

  <div class="patient-box">
    <p><strong>Paciente:</strong> ${escapar(reporte.usuaria.nombre)}</p>
    <p><strong>Condiciones / Diagnósticos declarados:</strong> ${escapar(diagnosticosTexto)}</p>
    <p><strong>Medicación habitual declarada:</strong> ${escapar(medicamentosTexto)}</p>
  </div>

  <div class="kpi-grid">
    <div class="kpi">
      <div class="kpi-val">${reporte.resumenGeneral.totalDiasRegistrados} días</div>
      <div class="kpi-lbl">Días registrados</div>
    </div>
    <div class="kpi">
      <div class="kpi-val">${reporte.resumenGeneral.diasConSangrado} días</div>
      <div class="kpi-lbl">Días con sangrado</div>
    </div>
    <div class="kpi">
      <div class="kpi-val">${reporte.resumenGeneral.promedioHorasSueno !== null ? `${reporte.resumenGeneral.promedioHorasSueno} h` : '—'}</div>
      <div class="kpi-lbl">Promedio de sueño</div>
    </div>
    <div class="kpi">
      <div class="kpi-val">${reporte.resumenGeneral.diasConActividad} días</div>
      <div class="kpi-lbl">Con actividad física</div>
    </div>
  </div>

  <h2>1. Síntomas y dolores más frecuentes</h2>
  <table>
    <thead>
      <tr>
        <th>Síntoma / Dolor</th>
        <th>Frecuencia</th>
        <th>Intensidad (escala 1–10)</th>
      </tr>
    </thead>
    <tbody>
      ${filasSintomas}
    </tbody>
  </table>

  <h2>2. Alimentación y respuesta sintomática posterior</h2>
  <table>
    <thead>
      <tr>
        <th>Alimento / Ingrediente</th>
        <th>Frecuencia con malestar</th>
        <th>Sensaciones reportadas</th>
      </tr>
    </thead>
    <tbody>
      ${filasAlimentos}
    </tbody>
  </table>

  <h2>3. Correlaciones observadas (emocionalidad, sueño, actividad y ciclo)</h2>
  <div class="notes-box">
    <p><strong>Emocionalidad y umbral de dolor:</strong> ${escapar(textoEmocionalidad)}</p>
    <p><strong>Sueño y dolor:</strong> ${
      reporte.sueno.dolorTrasPocoSueno !== null && reporte.sueno.dolorTrasBuenSueno !== null
        ? `Dolor promedio de ${reporte.sueno.dolorTrasPocoSueno}/10 tras dormir menos de 6.5 h frente a ${reporte.sueno.dolorTrasBuenSueno}/10 con ≥ 6.5 h de descanso.`
        : 'Datos insuficientes para comparar bloques de sueño.'
    }</p>
    <p><strong>Actividad física:</strong> ${
      reporte.actividad.dolorConEjercicio !== null
        ? `Dolor promedio de ${reporte.actividad.dolorConEjercicio}/10 en días con actividad física frente a ${reporte.actividad.dolorSinEjercicio ?? 0}/10 en días sin actividad.`
        : 'Sin actividad física registrada en el período.'
    }</p>
    <p><strong>Ciclo y sangrado:</strong> ${
      reporte.ciclo.dolorEnSangrado !== null
        ? `Dolor promedio de ${reporte.ciclo.dolorEnSangrado}/10 durante días con sangrado frente a ${reporte.ciclo.dolorFueraSangrado ?? 0}/10 fuera del sangrado.`
        : 'Sin días de sangrado registrados en el período.'
    }</p>
  </div>

  <h2>4. Bitácora diaria reciente (últimos 14 días registrados)</h2>
  <table>
    <thead>
      <tr>
        <th>Fecha</th>
        <th>Sangrado</th>
        <th>Dolores y síntomas</th>
        <th>Ánimo</th>
        <th>Sueño</th>
        <th>Medicación</th>
      </tr>
    </thead>
    <tbody>
      ${filasBitacora}
    </tbody>
  </table>

  <div class="footer">
    Documento generado automáticamente a partir de los registros personales de la usuaria en Kuyén. Este reporte sirve como apoyo descriptivo para consulta médica y no constituye un diagnóstico clínico por sí mismo.
  </div>
</body>
</html>
  `;

  // Servicio nativo de impresión / Guardar como PDF del sistema operativo Android (Samsung Print Spooler)
  if (modo === 'imprimir' || Platform.OS === 'web') {
    await Print.printAsync({ html });
    return 'printed';
  }

  // Intentar Share Sheet nativo; si Android restringe FileProvider en Expo Go, abre Print Spooler nativo automáticamente
  try {
    const { uri } = await Print.printToFileAsync({ html });
    const puedeCompartir = await Sharing.isAvailableAsync();
    if (puedeCompartir) {
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: 'Compartir reporte médico Kuyén (PDF)',
        UTI: 'com.adobe.pdf',
      });
      return uri;
    }
  } catch {
    // Fallback automático al servicio nativo de impresión / guardar como PDF de Android
  }

  await Print.printAsync({ html });
  return 'printed';
}