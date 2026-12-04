import { to180, to360 } from "./utils.mjs";

export class Inertia {
  constructor(
    mass,
    friction,
    position = 0,
    limit = (x) => x,
    dlimit = (x) => x,
    tmax = 5,
  ) {
    this.mass = mass;
    this.friction = friction;
    this.time = Date.now();
    this.acceleration = 0;
    this.speed = 0;
    this.position = position;
    this.limit = limit;
    this.dlimit = dlimit;
    this.tmax = tmax;
  }

  integrate(force, position) {
    const time = Date.now();
    const dt = Math.min(this.tmax, (time - this.time) / 33); // dt=1 per frame at 30Hz
    if ((dt == this.tmax && position != null) || !isFinite(this.position)) {
      this.acceleration = 0;
      this.speed = 0;
      this.position = position;
    } else {
      this.acceleration = force / this.mass - this.friction * this.speed;
      this.speed += this.acceleration * dt;
      this.position = this.limit(this.position + this.speed * dt);
    }
    this.time = time;
    return this.position;
  }

  to(target) {
    return this.integrate(this.dlimit(target - this.position), target);
  }
}

export function animate(canvas, data, draw) {
  canvas.target = data.value;
  if (canvas.running) return;
  canvas.running = true;

  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const inertia = new Inertia(
    data.mass,
    data.friction,
    canvas.target,
    to360,
    to180,
  );

  function loop() {
    const bcr = canvas.getBoundingClientRect();
    const { width, height } = bcr;
    canvas.width = width;
    canvas.height = height;
    if (!width) return;
    const value = inertia.to(canvas.target);
    draw(ctx, value);
    if (canvas.running) requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
}
