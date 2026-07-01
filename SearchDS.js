/**
 * A simple 2d search data structure based on a regular grid
 **/
class SearchDS {
	
	constructor (x, y, w, h, nx = 30, ny = 30) {
		Object.assign(this, {x,y,w,h,nx,ny});
		this.mbr = MBR.fromRect(x,y,w,h);
		this.dx = w/nx;
		this.dy = h/ny;
		this.cells = [];
	}
	
	*cellIndicesForMbr (mbr) {
		let ixmin = max(0,floor((mbr.min.x-this.x)/this.dx));
		let ixmax = min(this.nx-1,floor((mbr.max.x-this.x)/this.dx));
		let iymin = max(0,floor((mbr.min.y-this.y)/this.dy));
		let iymax = min(this.ny-1,floor((mbr.max.y-this.y)/this.dy));
		for (let ix = ixmin; ix <= ixmax; ix++) {
			for (let iy = iymin; iy <= iymax; iy++) {
				yield ix + iy * this.nx;
			}
		}
	}
	
	add (mbr, value) {
		//if (!mbr.containedIn(this.mbr)) throw "MBR not contained in search ds";
		for (let icell of this.cellIndicesForMbr(mbr)) {
			let cell = this.cells[icell] || [];
			cell.push ({mbr,value});
			this.cells[icell] = cell
		}
	}
	
	*valuesInMbr (mbr) {
		//if (!mbr.containedIn(this.mbr)) throw "MBR not contained in search ds";
		let duplicates = new Set();
		for (let icell of this.cellIndicesForMbr(mbr)) {
			let cell = this.cells[icell] || [];
			for (let entry of cell) {
				if (entry.mbr.intersects(mbr) && !duplicates.has(entry.value)) {
					yield (entry.value);
					duplicates.add(entry.value)
				}
			}
		}
	}
}