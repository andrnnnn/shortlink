// Minimal ISO/IEC 18004 QR Code generator (Byte mode, ECC Level M, Versions 1-12).
// Generates QR codes locally in the browser without leaking URLs to third-party APIs.

const ECC_M_SPEC: ReadonlyArray<readonly [number, number, number, number, number, number]> = [
    [0, 0, 0, 0, 0, 0], // placeholder for 1-based indexing
    [16, 10, 1, 16, 0, 0], // V1 (21x21)
    [28, 16, 1, 28, 0, 0], // V2 (25x25)
    [44, 26, 1, 44, 0, 0], // V3 (29x29)
    [64, 18, 2, 32, 0, 0], // V4 (33x33)
    [86, 24, 2, 43, 0, 0], // V5 (37x37)
    [108, 16, 4, 27, 0, 0], // V6 (41x41)
    [124, 18, 4, 31, 0, 0], // V7 (45x45)
    [154, 22, 2, 38, 2, 39], // V8 (49x49)
    [182, 22, 3, 36, 2, 37], // V9 (53x53)
    [216, 26, 4, 43, 1, 44], // V10 (57x57)
    [254, 30, 1, 50, 4, 51], // V11 (61x61)
    [290, 22, 6, 36, 2, 37], // V12 (65x65)
];

const ALIGNMENT_CENTERS: ReadonlyArray<readonly number[]> = [
    [],
    [],
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42],
    [6, 26, 46],
    [6, 28, 50],
    [6, 30, 54],
    [6, 32, 58],
];

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(() => {
    let x = 1;
    for (let i = 0; i < 255; i++) {
        GF_EXP[i] = x;
        GF_LOG[x] = i;
        x <<= 1;
        if (x & 0x100) {
            x ^= 0x11d;
        }
    }
    for (let i = 255; i < 512; i++) {
        GF_EXP[i] = GF_EXP[i - 255];
    }
})();

function gfMul(a: number, b: number): number {
    if (a === 0 || b === 0) {
        return 0;
    }
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree: number): Uint8Array {
    let poly = new Uint8Array([1]);
    for (let i = 0; i < degree; i++) {
        const next = new Uint8Array(poly.length + 1);
        const factor = GF_EXP[i];
        for (let j = 0; j < poly.length; j++) {
            next[j] ^= poly[j];
            next[j + 1] ^= gfMul(poly[j], factor);
        }
        poly = next;
    }
    return poly;
}

function rsComputeEcc(data: Uint8Array, ecCount: number): Uint8Array {
    const gen = rsGeneratorPoly(ecCount);
    const buf = new Uint8Array(data.length + ecCount);
    buf.set(data);
    for (let i = 0; i < data.length; i++) {
        const coef = buf[i];
        if (coef !== 0) {
            for (let j = 0; j < gen.length; j++) {
                buf[i + j] ^= gfMul(gen[j], coef);
            }
        }
    }
    return buf.slice(data.length);
}

function selectVersion(byteLength: number): number {
    for (let v = 1; v < ECC_M_SPEC.length; v++) {
        const totalDataBytes = ECC_M_SPEC[v][0];
        const headerBits = v <= 9 ? 4 + 8 : 4 + 16;
        const maxPayloadBytes = Math.floor((totalDataBytes * 8 - headerBits) / 8);
        if (byteLength <= maxPayloadBytes) {
            return v;
        }
    }
    throw new Error('URL terlalu panjang untuk kode QR lokal.');
}

function encodeDataCodewords(bytes: Uint8Array, version: number): Uint8Array {
    const totalDataBytes = ECC_M_SPEC[version][0];
    const capacityBits = totalDataBytes * 8;
    const bits: number[] = [];

    const pushBits = (value: number, length: number) => {
        for (let i = length - 1; i >= 0; i--) {
            bits.push((value >>> i) & 1);
        }
    };

    pushBits(0b0100, 4); // Byte mode
    pushBits(bytes.length, version <= 9 ? 8 : 16);
    for (const byte of bytes) {
        pushBits(byte, 8);
    }

    const terminatorLen = Math.min(4, capacityBits - bits.length);
    pushBits(0, terminatorLen);

    while (bits.length % 8 !== 0) {
        bits.push(0);
    }

    const codewords = new Uint8Array(totalDataBytes);
    let idx = 0;
    for (let i = 0; i < bits.length; i += 8) {
        let byte = 0;
        for (let b = 0; b < 8; b++) {
            byte = (byte << 1) | bits[i + b];
        }
        codewords[idx++] = byte;
    }

    let padIdx = 0;
    while (idx < totalDataBytes) {
        codewords[idx++] = padIdx % 2 === 0 ? 0xec : 0x11;
        padIdx++;
    }

    return codewords;
}

function interleaveBlocks(dataCodewords: Uint8Array, version: number): Uint8Array {
    const [, ecPerBlock, g1Blocks, g1DataLen, g2Blocks, g2DataLen] = ECC_M_SPEC[version];
    const dataBlocks: Uint8Array[] = [];
    const ecBlocks: Uint8Array[] = [];

    let offset = 0;
    for (let i = 0; i < g1Blocks; i++) {
        const block = dataCodewords.slice(offset, offset + g1DataLen);
        dataBlocks.push(block);
        ecBlocks.push(rsComputeEcc(block, ecPerBlock));
        offset += g1DataLen;
    }
    for (let i = 0; i < g2Blocks; i++) {
        const block = dataCodewords.slice(offset, offset + g2DataLen);
        dataBlocks.push(block);
        ecBlocks.push(rsComputeEcc(block, ecPerBlock));
        offset += g2DataLen;
    }

    const totalBlocks = g1Blocks + g2Blocks;
    const maxDataLen = Math.max(g1DataLen, g2DataLen);
    const result = new Uint8Array(dataCodewords.length + totalBlocks * ecPerBlock);
    let out = 0;

    for (let i = 0; i < maxDataLen; i++) {
        for (const block of dataBlocks) {
            if (i < block.length) {
                result[out++] = block[i];
            }
        }
    }
    for (let i = 0; i < ecPerBlock; i++) {
        for (const block of ecBlocks) {
            result[out++] = block[i];
        }
    }

    return result;
}

function bchRemainder(value: number, poly: number, polyDegree: number): number {
    let rem = value << polyDegree;
    for (let bit = 31; bit >= polyDegree; bit--) {
        if ((rem >>> bit) & 1) {
            rem ^= poly << (bit - polyDegree);
        }
    }
    return rem;
}

function computeFormatBits(mask: number): number {
    // ECC level M = 00
    const data = mask & 0b111;
    const bch = bchRemainder(data, 0x537, 10);
    return ((data << 10) | bch) ^ 0x5412;
}

function computeVersionBits(version: number): number {
    return (version << 12) | bchRemainder(version, 0x1f25, 12);
}

function maskMatches(mask: number, row: number, col: number): boolean {
    switch (mask) {
        case 0:
            return (row + col) % 2 === 0;
        case 1:
            return row % 2 === 0;
        case 2:
            return col % 3 === 0;
        case 3:
            return (row + col) % 3 === 0;
        case 4:
            return (Math.floor(row / 2) + Math.floor(col / 3)) % 2 === 0;
        case 5:
            return ((row * col) % 2) + ((row * col) % 3) === 0;
        case 6:
            return (((row * col) % 2) + ((row * col) % 3)) % 2 === 0;
        case 7:
            return (((row + col) % 2) + ((row * col) % 3)) % 2 === 0;
        default:
            return false;
    }
}

function penaltyScore(grid: Uint8Array, size: number): number {
    let score = 0;
    const at = (r: number, c: number) => grid[r * size + c];

    // Rule 1: 5+ consecutive same-color modules in row or col
    for (let r = 0; r < size; r++) {
        let runColor = at(r, 0);
        let runLen = 1;
        for (let c = 1; c < size; c++) {
            if (at(r, c) === runColor) {
                runLen++;
            } else {
                if (runLen >= 5) score += runLen - 2;
                runColor = at(r, c);
                runLen = 1;
            }
        }
        if (runLen >= 5) score += runLen - 2;
    }
    for (let c = 0; c < size; c++) {
        let runColor = at(0, c);
        let runLen = 1;
        for (let r = 1; r < size; r++) {
            if (at(r, c) === runColor) {
                runLen++;
            } else {
                if (runLen >= 5) score += runLen - 2;
                runColor = at(r, c);
                runLen = 1;
            }
        }
        if (runLen >= 5) score += runLen - 2;
    }

    // Rule 2: 2x2 same-color blocks
    for (let r = 0; r < size - 1; r++) {
        for (let c = 0; c < size - 1; c++) {
            const v = at(r, c);
            if (v === at(r, c + 1) && v === at(r + 1, c) && v === at(r + 1, c + 1)) {
                score += 3;
            }
        }
    }

    // Rule 3: Finder-like 1:1:3:1:1 patterns
    const matchPattern = (get: (i: number) => number, len: number) => {
        let hits = 0;
        for (let i = 0; i <= len - 11; i++) {
            const p0 = get(i);
            if (
                p0 === 1 &&
                get(i + 1) === 0 &&
                get(i + 2) === 1 &&
                get(i + 3) === 1 &&
                get(i + 4) === 1 &&
                get(i + 5) === 0 &&
                get(i + 6) === 1 &&
                get(i + 7) === 0 &&
                get(i + 8) === 0 &&
                get(i + 9) === 0 &&
                get(i + 10) === 0
            ) {
                hits++;
            } else if (
                p0 === 0 &&
                get(i + 1) === 0 &&
                get(i + 2) === 0 &&
                get(i + 3) === 0 &&
                get(i + 4) === 1 &&
                get(i + 5) === 0 &&
                get(i + 6) === 1 &&
                get(i + 7) === 1 &&
                get(i + 8) === 1 &&
                get(i + 9) === 0 &&
                get(i + 10) === 1
            ) {
                hits++;
            }
        }
        return hits * 40;
    };
    for (let r = 0; r < size; r++) {
        score += matchPattern((c) => at(r, c), size);
    }
    for (let c = 0; c < size; c++) {
        score += matchPattern((r) => at(r, c), size);
    }

    // Rule 4: Dark module ratio
    let dark = 0;
    for (let i = 0; i < grid.length; i++) {
        if (grid[i] === 1) dark++;
    }
    const percent = (dark * 100) / grid.length;
    const prevFive = Math.abs(Math.floor(percent / 5) * 5 - 50) / 5;
    const nextFive = Math.abs(Math.ceil(percent / 5) * 5 - 50) / 5;
    score += Math.min(prevFive, nextFive) * 10;

    return score;
}

export interface QrMatrix {
    size: number;
    modules: Uint8Array;
}

export function generateQrMatrix(text: string): QrMatrix {
    const bytes = new TextEncoder().encode(text);
    const version = selectVersion(bytes.length);
    const size = version * 4 + 17;
    const codewords = interleaveBlocks(encodeDataCodewords(bytes, version), version);

    const modules = new Uint8Array(size * size);
    const isFunction = new Uint8Array(size * size);

    const setFunc = (r: number, c: number, dark: boolean) => {
        if (r < 0 || c < 0 || r >= size || c >= size) return;
        modules[r * size + c] = dark ? 1 : 0;
        isFunction[r * size + c] = 1;
    };

    const drawFinder = (top: number, left: number) => {
        for (let r = -1; r <= 7; r++) {
            for (let c = -1; c <= 7; c++) {
                const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
                const onBorder = r === 0 || r === 6 || c === 0 || c === 6;
                const inCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
                setFunc(top + r, left + c, inOuter && (onBorder || inCenter));
            }
        }
    };

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
        const dark = i % 2 === 0;
        setFunc(6, i, dark);
        setFunc(i, 6, dark);
    }

    // Alignment patterns
    const centers = ALIGNMENT_CENTERS[version];
    for (const cy of centers) {
        for (const cx of centers) {
            const overlapsFinder = (cy <= 8 && cx <= 8) || (cy <= 8 && cx >= size - 8) || (cy >= size - 8 && cx <= 8);
            if (overlapsFinder) continue;
            for (let r = -2; r <= 2; r++) {
                for (let c = -2; c <= 2; c++) {
                    const dark = Math.max(Math.abs(r), Math.abs(c)) !== 1;
                    setFunc(cy + r, cx + c, dark);
                }
            }
        }
    }

    // Reserve format info + dark module
    for (let i = 0; i <= 8; i++) {
        if (i !== 6) {
            setFunc(8, i, false);
            setFunc(i, 8, false);
        }
    }
    for (let i = 0; i < 8; i++) {
        setFunc(8, size - 1 - i, false);
        setFunc(size - 1 - i, 8, false);
    }
    setFunc(4 * version + 9, 8, true);

    // Version info for >= 7
    if (version >= 7) {
        const vBits = computeVersionBits(version);
        for (let i = 0; i < 18; i++) {
            const bit = ((vBits >>> i) & 1) === 1;
            const a = Math.floor(i / 3);
            const b = (i % 3) + size - 11;
            setFunc(a, b, bit);
            setFunc(b, a, bit);
        }
    }

    // Place data bits in zigzag columns
    let bitIndex = 0;
    const totalBits = codewords.length * 8;
    for (let right = size - 1; right >= 1; right -= 2) {
        if (right === 6) right--;
        const upward = ((size - 1 - right) & 2) === 0;
        for (let step = 0; step < size; step++) {
            const row = upward ? size - 1 - step : step;
            for (let offset = 0; offset < 2; offset++) {
                const col = right - offset;
                if (isFunction[row * size + col]) continue;
                let bit = 0;
                if (bitIndex < totalBits) {
                    bit = (codewords[bitIndex >>> 3] >>> (7 - (bitIndex & 7))) & 1;
                }
                modules[row * size + col] = bit;
                bitIndex++;
            }
        }
    }

    // Evaluate all 8 masks and apply best
    let bestMask = 0;
    let bestPenalty = Number.POSITIVE_INFINITY;
    let bestGrid = modules;

    for (let mask = 0; mask < 8; mask++) {
        const candidate = new Uint8Array(modules);
        for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) {
                const idx = r * size + c;
                if (!isFunction[idx] && maskMatches(mask, r, c)) {
                    candidate[idx] ^= 1;
                }
            }
        }
        applyFormatBits(candidate, size, mask);
        const score = penaltyScore(candidate, size);
        if (score < bestPenalty) {
            bestPenalty = score;
            bestMask = mask;
            bestGrid = candidate;
        }
    }

    void bestMask;
    return { size, modules: bestGrid };
}

function applyFormatBits(grid: Uint8Array, size: number, mask: number): void {
    const fmt = computeFormatBits(mask);
    // Bit 14 (MSB) .. Bit 0 (LSB) per ISO/IEC 18004 format information placement
    for (let b = 0; b <= 5; b++) {
        const bit = (fmt >>> b) & 1;
        grid[b * size + 8] = bit;
        grid[8 * size + (size - 1 - b)] = bit;
    }
    grid[7 * size + 8] = (fmt >>> 6) & 1;
    grid[8 * size + (size - 7)] = (fmt >>> 6) & 1;
    grid[8 * size + 8] = (fmt >>> 7) & 1;
    grid[8 * size + (size - 8)] = (fmt >>> 7) & 1;
    grid[8 * size + 7] = (fmt >>> 8) & 1;
    grid[(size - 7) * size + 8] = (fmt >>> 8) & 1;
    for (let b = 9; b <= 14; b++) {
        const bit = (fmt >>> b) & 1;
        grid[8 * size + (14 - b)] = bit;
        grid[(size - 15 + b) * size + 8] = bit;
    }
}

export function qrMatrixToSvgPath(matrix: QrMatrix): string {
    const parts: string[] = [];
    for (let r = 0; r < matrix.size; r++) {
        for (let c = 0; c < matrix.size; c++) {
            if (matrix.modules[r * matrix.size + c] === 1) {
                parts.push(`M${c},${r}h1v1h-1z`);
            }
        }
    }
    return parts.join('');
}

export function createQrSvg(text: string, margin = 2): string {
    const matrix = generateQrMatrix(text);
    const total = matrix.size + margin * 2;
    const path = qrMatrixToSvgPath(matrix);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="#ffffff"/><path transform="translate(${margin},${margin})" d="${path}" fill="#000000"/></svg>`;
}
