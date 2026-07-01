// --- VARIÁVEIS GLOBAIS ---
let freePos, cnter, last, d, rings, trails;
let searchDS, candPoints, finished;
let palette, bkg, icolor;
const batchSize = 10;

// --- SETUP E EVENTOS ---
function setup() {
	createCanvas(windowWidth, windowHeight);
	generate();
}

function mousePressed() {
	generate();
}

// --- INICIALIZAÇÃO ---
function generate() {
	palette = random(palettes);
	bkg = palette[0];
	palette = palette.slice(1);
	d = min(width, height) / 40;
	candPoints = new Poisson(0, 0, width, height, d);
	cnter = candPoints.pop();
	freePos = [];
	trails = [
		[cnter]
	]
	last = {
		p: cnter,
		center: cnter,
		ring: 0,
		free: false
	};
	rings = 0;
	searchDS = new SearchDS(-d, -d, width + d*2, height + d*2);
	addToDS(last);
	finished = false;
}

// --- ESTRUTURAS DE DADOS DE BUSCA ---
function addToDS(obj) {
	let mbr = MBR.fromRect(obj.p.x - d, obj.p.y - d, d * 2, d * 2);
	if (obj.free) {
		obj.index = freePos.length;
		freePos.push(obj);
	}
	searchDS.add(mbr, obj);
}

function* freeNeighbors(p, dmax = d) {
	let mbr = MBR.fromRect(p.x - dmax, p.y - dmax, dmax * 2, dmax * 2);
	if (mbr.containedIn(searchDS.mbr))
		for (let obj of searchDS.valuesInMbr(mbr)) {
			if (obj.free) yield obj;
		}
}

function* neighborsWithin(p, dmax) {
	let mbr = MBR.fromRect(p.x - dmax, p.y - dmax, dmax * 2, dmax * 2);
	for (let obj of searchDS.valuesInMbr(mbr)) {
		if (obj.p.dist(p) <= dmax) yield obj;
	}
}

// --- CRESCIMENTO GEOMÉTRICO MUTANTE ---
function addRing() {
	rings++;
	let r = d * rings;
	let baseAng = random(TAU);
	
	let ladosOpcoes = [3, 4, 6]; 
	let numLados = ladosOpcoes[floor(cnter.x) % ladosOpcoes.length]; 
	
	let vertices = [];
	for (let i = 0; i < numLados; i++) {
		vertices.push(createVector(r, 0).rotate(baseAng + (TWO_PI / numLados) * i));
	}

	for (let i = 0; i < numLados; i++) {
		let startV = vertices[i];
		let endV = vertices[(i + 1) % numLados];
		
		let edgeLen = p5.Vector.dist(startV, endV);
		let n = floor(edgeLen / d);
		
		for (let j = 0; j < n; j++) {
			let offset = p5.Vector.lerp(startV, endV, j / n);
			let p = cnter.copy().add(offset);

			if (searchDS.mbr.contains(p, d / 2) &&
				neighborsWithin(p, d - 0.1).next().done) {
				addToDS({
					p: p,
					center: cnter,
					ring: rings,
					free: true
				});
			}
		}
	}
}

// --- MOTOR DE DESENHO E CONEXÕES ---
function draw() {
	background(bkg);
	noFill();
	strokeJoin(MITER); 
	strokeWeight(d / 2);
	let icolor = 0;
	
	for (let trail of trails) {
		stroke(palette[icolor]);
		
		drawingContext.shadowBlur = 15; 
		drawingContext.shadowColor = palette[icolor];
		
		icolor = (icolor + 1) % palette.length;
		beginShape()
		for (let p of trail) {
			vertex(p.x, p.y)
		}
		endShape();
	}
	
	drawingContext.shadowBlur = 0;
	
	for (let ibatch = 0; ibatch < batchSize; ibatch++) {
		if (finished) return;

		let placed = false;
		let tries = 0;
		let bestDist = Infinity,
			best = -1;
		let lastPos = last.p;
		
		while (!placed && tries++ < 2) {
			if (freePos.length == 0) {
				if (random() < 0.4) {
					do {
						if (candPoints.length == 0) {
							finished = true;
							return;
						}
						cnter = candPoints.pop();
					} while (!neighborsWithin(cnter, d - 0.1).next().done);
					rings = 0;
				}
				addRing();
				addRing();
			}
			for (let neigh of freeNeighbors(lastPos, d * 2)) {
				let p = neigh.p;
				let dlast = p.dist(lastPos);
				if (dlast < bestDist) {
					best = neigh;
					bestDist = dlast;
					placed = true;
				}
			}
		}
		
		if (!placed) {
			if (freePos.length == 0) return;
			best = freePos.pop();
			bestDist = best.p.dist(lastPos);
		} else {
			let k = freePos.length - 1;
			freePos[best.index] = freePos[k];
			freePos[best.index].index = best.index;
			freePos.pop();
		}
		
		let prev = last;
		last = best;
		last.free = false;
		
		if (bestDist < d * 3.0) {
			trails[trails.length - 1].push(last.p);
		} else {
			trails.push([last.p]);
		}
	}
}