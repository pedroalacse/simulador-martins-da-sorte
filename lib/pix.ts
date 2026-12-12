// Gera o "Pix copia e cola" (BR Code estático do Banco Central) a partir da chave Pix.
// O mesmo texto vira o QR Code da caixinha de apoio.

const field = (id: string, value: string) => id + String(value.length).padStart(2, '0') + value;

// Nome e cidade no BR Code: sem acentos, maiúsculas, com limite de tamanho
const clean = (s: string, max: number) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 ]/g, '').toUpperCase().trim().slice(0, max);

function crc16(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
      crc &= 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function pixCopiaECola(chave: string, nome: string, cidade: string): string {
  const conta = field('00', 'br.gov.bcb.pix') + field('01', chave.trim());
  const semCrc =
    field('00', '01') +
    field('26', conta) +
    field('52', '0000') +
    field('53', '986') +
    field('58', 'BR') +
    field('59', clean(nome, 25)) +
    field('60', clean(cidade, 15)) +
    field('62', field('05', '***')) +
    '6304';
  return semCrc + crc16(semCrc);
}
