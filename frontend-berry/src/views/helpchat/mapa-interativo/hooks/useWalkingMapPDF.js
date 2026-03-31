import { useState, useCallback, useMemo } from 'react';
import { enqueueSnackbar } from 'notistack';
import booleanPointInPolygon from '@turf/boolean-point-in-polygon';
import { point as turfPoint } from '@turf/helpers';
import jsPDF from 'jspdf';

// Haversine distance in km (replaces @turf/distance to avoid extra dependency)
function haversineKm(a, b) {
  const toRad = (v) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b[1] - a[1]);
  const dLon = toRad(b[0] - a[0]);
  const sin2 = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(sin2), Math.sqrt(1 - sin2));
}
import 'jspdf-autotable';

export default function useWalkingMapPDF(contacts = []) {
  const [selectedArea, setSelectedArea] = useState(null);
  const [sortBy, setSortBy] = useState('street'); // 'street' | 'proximity'
  const [title, setTitle] = useState('Mapa de Caminhada');
  const [loading, setLoading] = useState(false);

  // Filter contacts whose coordinates fall within the selected polygon
  const filteredContacts = useMemo(() => {
    if (!selectedArea || !contacts.length) return [];
    return contacts.filter((c) => {
      if (c.latitude == null || c.longitude == null) return false;
      try {
        const pt = turfPoint([c.longitude, c.latitude]);
        return booleanPointInPolygon(pt, selectedArea);
      } catch {
        return false;
      }
    });
  }, [contacts, selectedArea]);

  // Sort contacts by street (alphabetical) or by proximity (nearest-neighbor)
  const sortedContacts = useMemo(() => {
    if (!filteredContacts.length) return [];
    const list = [...filteredContacts];

    if (sortBy === 'street') {
      return list.sort((a, b) => (a.street || '').localeCompare(b.street || '', 'pt-BR'));
    }

    // Nearest-neighbor ordering
    if (sortBy === 'proximity' && list.length > 1) {
      const ordered = [list.shift()];
      while (list.length > 0) {
        const last = ordered[ordered.length - 1];
        let minDist = Infinity;
        let minIdx = 0;
        for (let i = 0; i < list.length; i++) {
          const d = haversineKm(
            [last.longitude, last.latitude],
            [list[i].longitude, list[i].latitude]
          );
          if (d < minDist) {
            minDist = d;
            minIdx = i;
          }
        }
        ordered.push(list.splice(minIdx, 1)[0]);
      }
      return ordered;
    }

    return list;
  }, [filteredContacts, sortBy]);

  const generatePDF = useCallback(async (mapImageDataURL) => {
    if (sortedContacts.length === 0) {
      enqueueSnackbar('Nenhum contato encontrado na área selecionada', { variant: 'warning' });
      return null;
    }

    setLoading(true);
    try {
      const doc = new jsPDF('p', 'mm', 'a4');

      // Header
      doc.setFontSize(16);
      doc.text(title, 14, 20);
      doc.setFontSize(10);
      doc.text(`Gerado em: ${new Date().toLocaleDateString('pt-BR')}`, 14, 28);
      doc.text(`Total de contatos: ${sortedContacts.length}`, 14, 34);

      // Map image
      let tableStartY = 42;
      if (mapImageDataURL) {
        try {
          doc.addImage(mapImageDataURL, 'PNG', 14, 40, 180, 100);
          tableStartY = 148;
        } catch {
          // If image fails, skip it and start table earlier
        }
      }

      // Contacts table
      doc.autoTable({
        startY: tableStartY,
        head: [['#', 'Nome', 'Endereço', 'Telefone', 'Estágio']],
        body: sortedContacts.map((c, i) => [
          i + 1,
          c.name || '',
          `${c.street || ''}, ${c.addressNumber || ''} - ${c.neighborhood || ''}, ${c.city || ''}`,
          c.number || '',
          c.pipelineStage?.name || c.pipelineStage || ''
        ]),
        styles: { fontSize: 8 },
        headStyles: { fillColor: [33, 150, 243] }
      });

      doc.save(`${title.replace(/\s+/g, '_')}.pdf`);
      enqueueSnackbar('PDF gerado com sucesso!', { variant: 'success' });
      return doc;
    } catch (err) {
      enqueueSnackbar('Erro ao gerar PDF', { variant: 'error' });
      return null;
    } finally {
      setLoading(false);
    }
  }, [sortedContacts, title]);

  return {
    selectedArea,
    setSelectedArea,
    filteredContacts: sortedContacts,
    generatePDF,
    sortBy,
    setSortBy,
    title,
    setTitle,
    loading
  };
}
