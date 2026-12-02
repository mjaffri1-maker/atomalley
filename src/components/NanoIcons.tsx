import React from 'react';
import { NanoIconId } from '../types/game';

/**
 * Draws bespoke, high-contrast scientific diagrams onto a 2D HTML5 Canvas
 * so 3D gate signboards render crisp, unmistakable nanotechnology graphics.
 */
export function drawNanoIconToCanvas(
  ctx: CanvasRenderingContext2D,
  iconId: NanoIconId,
  cx: number,
  cy: number,
  r: number,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (iconId) {
    case 'lnp-mrna': {
      // Lipid nanoparticle shell + inner mRNA wave
      ctx.fillStyle = '#dbeafe';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = r * 0.14;
      ctx.stroke();
      // Lipid head beads around perimeter
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.88, Math.sin(a) * r * 0.88, r * 0.12, 0, Math.PI * 2);
        ctx.fill();
      }
      // mRNA strand inside
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = r * 0.14;
      ctx.beginPath();
      for (let t = -0.52; t <= 0.52; t += 0.08) {
        const x = t * r;
        const y = Math.sin(t * 9) * r * 0.25;
        if (t === -0.52) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      break;
    }

    case 'liposome': {
      // Phospholipid bilayer double ring + aqueous core
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = r * 0.12;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0ea5e9';
      ctx.lineWidth = r * 0.1;
      ctx.stroke();
      // Drug payload dots inside core
      ctx.fillStyle = '#7c3aed';
      [[-0.18, -0.1], [0.18, -0.14], [0, 0.18]].forEach(([dx, dy]) => {
        ctx.beginPath();
        ctx.arc(dx * r, dy * r, r * 0.13, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }

    case 'peg-stealth': {
      // Core nanoparticle with protective wavy PEG brush hairs
      ctx.strokeStyle = '#06b6d4';
      ctx.lineWidth = r * 0.11;
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45);
        ctx.lineTo(Math.cos(a) * r * 0.94, Math.sin(a) * r * 0.94);
        ctx.stroke();
      }
      ctx.fillStyle = '#1e40af';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#93c5fd';
      ctx.beginPath();
      ctx.arc(-r * 0.12, -r * 0.12, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'epr-tumor': {
      // Leaky vessel walls with nanoparticles slipping into tumor cluster
      ctx.fillStyle = '#fecdd3';
      ctx.beginPath();
      ctx.arc(0, r * 0.35, r * 0.52, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e11d48';
      ctx.lineWidth = r * 0.1;
      ctx.stroke();
      // Top vessel segments with leaky gap
      ctx.strokeStyle = '#be123c';
      ctx.lineWidth = r * 0.16;
      ctx.beginPath();
      ctx.moveTo(-r * 0.9, -r * 0.55);
      ctx.lineTo(-r * 0.25, -r * 0.55);
      ctx.moveTo(r * 0.25, -r * 0.55);
      ctx.lineTo(r * 0.9, -r * 0.55);
      ctx.stroke();
      // Nanoparticles streaming through gap
      ctx.fillStyle = '#2563eb';
      [[0, -0.5], [-0.12, -0.15], [0.14, 0.08], [0, 0.36]].forEach(([dx, dy]) => {
        ctx.beginPath();
        ctx.arc(dx * r, dy * r, r * 0.12, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }

    case 'antibody-target': {
      // Nanoparticle with Y-shaped antibodies docking onto receptors
      ctx.fillStyle = '#ede9fe';
      ctx.beginPath();
      ctx.arc(0, r * 0.1, r * 0.48, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7c3aed';
      ctx.lineWidth = r * 0.12;
      ctx.stroke();
      // Y-shaped antibodies around top/sides
      const angles = [-Math.PI / 2, -Math.PI / 6, (-5 * Math.PI) / 6];
      ctx.strokeStyle = '#059669';
      ctx.lineWidth = r * 0.11;
      angles.forEach((a) => {
        ctx.save();
        ctx.translate(0, r * 0.1);
        ctx.rotate(a + Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.48);
        ctx.lineTo(0, -r * 0.78);
        ctx.lineTo(-r * 0.2, -r * 0.96);
        ctx.moveTo(0, -r * 0.78);
        ctx.lineTo(r * 0.2, -r * 0.96);
        ctx.stroke();
        ctx.restore();
      });
      break;
    }

    case 'dendrimer': {
      // Symmetrical tree-like branched generations
      ctx.strokeStyle = '#9333ea';
      ctx.lineWidth = r * 0.1;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const mx = Math.cos(a) * r * 0.48;
        const my = Math.sin(a) * r * 0.48;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(mx, my);
        ctx.stroke();
        [-0.35, 0.35].forEach((da) => {
          const ex = mx + Math.cos(a + da) * r * 0.4;
          const ey = my + Math.sin(a + da) * r * 0.4;
          ctx.beginPath();
          ctx.moveTo(mx, my);
          ctx.lineTo(ex, ey);
          ctx.stroke();
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.arc(ex, ey, r * 0.1, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      ctx.fillStyle = '#7c3aed';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'micelle': {
      // Single-layer ring of hydrophilic heads pointing out, tails inward
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = r * 0.08;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.22, Math.sin(a) * r * 0.22);
        ctx.lineTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78);
        ctx.stroke();
        ctx.fillStyle = '#0284c7';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.84, Math.sin(a) * r * 0.84, r * 0.12, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'gold-shell': {
      // Metallic golden nanoshell + infrared wave arrow
      const grad = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r * 0.85);
      grad.addColorStop(0, '#fef08a');
      grad.addColorStop(0.65, '#f59e0b');
      grad.addColorStop(1, '#b45309');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.76, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
      // Heat rays
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = r * 0.1;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85);
        ctx.lineTo(Math.cos(a) * r * 1.02, Math.sin(a) * r * 1.02);
        ctx.stroke();
      }
      break;
    }

    case 'lateral-flow': {
      // Rapid test strip cassette with ruby-red gold nanoparticle lines
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = r * 0.1;
      ctx.beginPath();
      ctx.roundRect(-r * 0.9, -r * 0.42, r * 1.8, r * 0.84, r * 0.18);
      ctx.fill();
      ctx.stroke();
      // Sample well
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(-r * 0.55, 0, r * 0.18, 0, Math.PI * 2);
      ctx.fill();
      // Result window + C & T red bands
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-r * 0.18, -r * 0.24, r * 0.9, r * 0.48);
      ctx.fillStyle = '#e11d48';
      ctx.fillRect(r * 0.05, -r * 0.22, r * 0.14, r * 0.44);
      ctx.fillRect(r * 0.38, -r * 0.22, r * 0.14, r * 0.44);
      break;
    }

    case 'nanopore': {
      // Membrane pore with DNA strand threading through
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-r * 0.92, -r * 0.2, r * 0.64, r * 0.4);
      ctx.fillRect(r * 0.28, -r * 0.2, r * 0.64, r * 0.4);
      ctx.strokeStyle = '#0f766e';
      ctx.lineWidth = r * 0.12;
      ctx.strokeRect(-r * 0.28, -r * 0.3, r * 0.56, r * 0.6);
      // DNA thread
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = r * 0.14;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.92);
      ctx.quadraticCurveTo(r * 0.2, -r * 0.4, 0, 0);
      ctx.quadraticCurveTo(-r * 0.2, r * 0.4, 0, r * 0.92);
      ctx.stroke();
      break;
    }

    case 'bioimaging':
    case 'quantum-dot': {
      // Glowing multicolor quantum dots
      const dots: [number, number, number, string][] = [
        [-0.38, 0.2, 0.34, '#2563eb'],
        [0.05, -0.28, 0.38, '#10b981'],
        [0.42, 0.24, 0.42, '#ef4444'],
      ];
      dots.forEach(([dx, dy, dr, col]) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(dx * r, dy * r, dr * r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.beginPath();
        ctx.arc((dx - dr * 0.3) * r, (dy - dr * 0.3) * r, dr * 0.28 * r, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }

    case 'spion-magnet': {
      // U-shaped magnet attracting magnetic iron oxide nanoparticles
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = r * 0.24;
      ctx.beginPath();
      ctx.arc(0, -r * 0.05, r * 0.55, Math.PI, 0, false);
      ctx.lineTo(r * 0.55, r * 0.45);
      ctx.moveTo(-r * 0.55, -r * 0.05);
      ctx.lineTo(-r * 0.55, r * 0.45);
      ctx.stroke();
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-r * 0.67, r * 0.32, r * 0.24, r * 0.22);
      ctx.fillRect(r * 0.43, r * 0.32, r * 0.24, r * 0.22);
      ctx.fillStyle = '#334155';
      [[-0.2, 0.75], [0.18, 0.72], [0, 0.55]].forEach(([dx, dy]) => {
        ctx.beginPath();
        ctx.arc(dx * r, dy * r, r * 0.13, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }

    case 'cnt-sensor':
    case 'nanotube': {
      // Rolled hexagonal carbon nanotube cylinder
      ctx.save();
      ctx.rotate(-0.45);
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(-r * 0.85, -r * 0.36, r * 1.7, r * 0.72, r * 0.28);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = r * 0.09;
      for (let x = -0.55; x <= 0.55; x += 0.36) {
        ctx.beginPath();
        ctx.moveTo(x * r, -r * 0.32);
        ctx.lineTo((x + 0.18) * r, 0);
        ctx.lineTo(x * r, r * 0.32);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'spr-optics': {
      // Gold film prism + reflected laser beam
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = r * 0.1;
      ctx.beginPath();
      ctx.moveTo(-r * 0.75, r * 0.45);
      ctx.lineTo(0, -r * 0.6);
      ctx.lineTo(r * 0.75, r * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = r * 0.12;
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, -r * 0.2);
      ctx.lineTo(0, r * 0.42);
      ctx.lineTo(r * 0.85, -r * 0.2);
      ctx.stroke();
      break;
    }

    case 'aptamer': {
      // Hairpin-folded nucleic acid loop locking onto a protein sphere
      ctx.strokeStyle = '#7c3aed';
      ctx.lineWidth = r * 0.14;
      ctx.beginPath();
      ctx.moveTo(-r * 0.22, r * 0.82);
      ctx.lineTo(-r * 0.22, 0);
      ctx.arc(0, -r * 0.2, r * 0.44, Math.PI * 0.8, Math.PI * 0.2, false);
      ctx.lineTo(r * 0.22, r * 0.82);
      ctx.stroke();
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(0, -r * 0.25, r * 0.24, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'sers-raman': {
      // Metallic nanosphere pair with bright electromagnetic hotspot between them
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(-r * 0.46, 0, r * 0.38, 0, Math.PI * 2);
      ctx.arc(r * 0.46, 0, r * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.11, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'dna-origami': {
      // Folded geometric DNA origami hexagon/helix box
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = r * 0.14;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
        const x = Math.cos(a) * r * 0.78;
        const y = Math.sin(a) * r * 0.78;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
      // Staple rungs
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = r * 0.12;
      [-0.32, 0, 0.32].forEach((y) => {
        ctx.beginPath();
        ctx.moveTo(-r * 0.45, y * r);
        ctx.lineTo(r * 0.45, y * r);
        ctx.stroke();
      });
      break;
    }

    case 'nanofiber': {
      // Criss-crossing electrospun nanofiber scaffold mesh
      ctx.strokeStyle = '#0d9488';
      ctx.lineWidth = r * 0.11;
      const lines: [number, number, number, number][] = [
        [-0.8, -0.5, 0.8, 0.35],
        [-0.8, 0.3, 0.8, -0.55],
        [-0.5, -0.8, 0.45, 0.8],
        [0.45, -0.8, -0.4, 0.8],
      ];
      lines.forEach(([x1, y1, x2, y2]) => {
        ctx.beginPath();
        ctx.moveTo(x1 * r, y1 * r);
        ctx.lineTo(x2 * r, y2 * r);
        ctx.stroke();
      });
      ctx.fillStyle = '#ec4899';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'crispr-lnp': {
      // Lipid circle + molecular scissors / guide RNA
      ctx.fillStyle = '#dcfce7';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#16a34a';
      ctx.lineWidth = r * 0.12;
      ctx.stroke();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = r * 0.13;
      ctx.beginPath();
      ctx.moveTo(-r * 0.4, -r * 0.35);
      ctx.lineTo(r * 0.42, r * 0.35);
      ctx.moveTo(-r * 0.4, r * 0.35);
      ctx.lineTo(r * 0.42, -r * 0.35);
      ctx.stroke();
      break;
    }

    case 'hydroxyapatite': {
      // Bone mineral crystal prism
      ctx.fillStyle = '#e0f2fe';
      ctx.strokeStyle = '#0369a1';
      ctx.lineWidth = r * 0.11;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.88);
      ctx.lineTo(r * 0.58, -r * 0.32);
      ctx.lineTo(r * 0.58, r * 0.42);
      ctx.lineTo(0, r * 0.88);
      ctx.lineTo(-r * 0.58, r * 0.42);
      ctx.lineTo(-r * 0.58, -r * 0.32);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'silver-np': {
      // Metallic silver shield sphere with Ag+ glow
      const grad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r * 0.82);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.55, '#cbd5e1');
      grad.addColorStop(1, '#475569');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = r * 0.09;
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.font = `700 ${Math.round(r * 0.62)}px "Outfit", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Ag⁺', 0, r * 0.04);
      break;
    }

    case 'plga-polymer': {
      // Biodegradable polymer sphere releasing drug droplets
      ctx.fillStyle = '#ede9fe';
      ctx.strokeStyle = '#6d28d9';
      ctx.lineWidth = r * 0.12;
      ctx.setLineDash([r * 0.22, r * 0.14]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#059669';
      [[-0.2, -0.15], [0.22, 0.15], [0.68, -0.58], [-0.68, 0.52]].forEach(([dx, dy]) => {
        ctx.beginPath();
        ctx.arc(dx * r, dy * r, r * 0.14, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }

    case 'ph-trigger': {
      // pH droplet badge
      ctx.fillStyle = '#fee2e2';
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = r * 0.12;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.88);
      ctx.bezierCurveTo(r * 0.75, -r * 0.1, r * 0.72, r * 0.82, 0, r * 0.82);
      ctx.bezierCurveTo(-r * 0.72, r * 0.82, -r * 0.75, -r * 0.1, 0, -r * 0.88);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#991b1b';
      ctx.font = `800 ${Math.round(r * 0.56)}px "Outfit", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('pH', 0, r * 0.2);
      break;
    }

    case 'peptide-gel': {
      // Self-assembling stacked peptide fibril waves
      ctx.strokeStyle = '#8b5cf6';
      ctx.lineWidth = r * 0.14;
      [-0.42, 0, 0.42].forEach((oy) => {
        ctx.beginPath();
        for (let t = -0.75; t <= 0.75; t += 0.1) {
          const x = t * r;
          const y = oy * r + Math.sin(t * 7) * r * 0.12;
          if (t === -0.75) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
      break;
    }

    case 'nanoscale': {
      // Precision nanoscale caliper ruler
      ctx.fillStyle = '#fef3c7';
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = r * 0.11;
      ctx.beginPath();
      ctx.roundRect(-r * 0.88, -r * 0.36, r * 1.76, r * 0.72, r * 0.14);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = r * 0.09;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(i * r * 0.22, -r * 0.36);
        ctx.lineTo(i * r * 0.22, i % 2 === 0 ? r * 0.04 : -r * 0.12);
        ctx.stroke();
      }
      ctx.fillStyle = '#78350f';
      ctx.font = `800 ${Math.round(r * 0.44)}px "Outfit", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('nm', 0, r * 0.2);
      break;
    }

    case 'surface-ratio': {
      // Subdivided nanocube grid
      const cells = 3;
      const size = (r * 1.38) / cells;
      const start = -r * 0.69;
      for (let gx = 0; gx < cells; gx++) {
        for (let gy = 0; gy < cells; gy++) {
          ctx.fillStyle = (gx + gy) % 2 === 0 ? '#3b82f6' : '#60a5fa';
          ctx.fillRect(start + gx * size + 2, start + gy * size + 2, size - 4, size - 4);
        }
      }
      break;
    }

    case 'graphene': {
      // 2D honeycomb hexagons
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = r * 0.11;
      const centers: [number, number][] = [
        [-0.36, -0.22],
        [0.36, -0.22],
        [0, 0.36],
      ];
      centers.forEach(([hx, hy]) => {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const x = hx * r + Math.cos(a) * r * 0.38;
          const y = hy * r + Math.sin(a) * r * 0.38;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();
      });
      break;
    }

    case 'fullerene': {
      // Soccer-ball C60 buckyball
      ctx.fillStyle = '#f1f5f9';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = r * 0.11;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Center pentagon
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        const x = Math.cos(a) * r * 0.34;
        const y = Math.sin(a) * r * 0.34;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.34, Math.sin(a) * r * 0.34);
        ctx.lineTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78);
        ctx.stroke();
      }
      break;
    }

    case 'lotus': {
      // Water droplet beading on superhydrophobic leaf
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.5, r * 0.86, r * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = r * 0.1;
      ctx.beginPath();
      ctx.arc(0, -r * 0.12, r * 0.48, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-r * 0.16, -r * 0.28, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'stm-probe': {
      // Sharp scanning tip hovering over atomic row
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.moveTo(-r * 0.45, -r * 0.85);
      ctx.lineTo(r * 0.45, -r * 0.85);
      ctx.lineTo(0, r * 0.18);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f59e0b';
      [-0.56, 0, 0.56].forEach((x) => {
        ctx.beginPath();
        ctx.arc(x * r, r * 0.62, r * 0.22, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }
  }

  ctx.restore();
}

/**
 * Renders the exact same scientific diagram as a crisp SVG/Canvas badge for HUD buttons and Field Guide.
 */
export const NanoIconBadge: React.FC<{
  iconId: NanoIconId;
  size?: number;
  className?: string;
}> = ({ iconId, size = 40, className = '' }) => {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    drawNanoIconToCanvas(ctx, iconId, size / 2, size / 2, size * 0.44);
  }, [iconId, size]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    />
  );
};
