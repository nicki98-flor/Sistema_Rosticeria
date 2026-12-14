import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DetalleVenta } from './detalle_venta.entity';

@Injectable()
export class DetalleVentaService {
  constructor(
    @InjectRepository(DetalleVenta)
    private readonly detalleRepo: Repository<DetalleVenta>,
  ) {}

  async findByVenta(idVenta: number): Promise<DetalleVenta[]> {
    return this.detalleRepo.find({
      where: { id_venta: idVenta },
      relations: ['producto'],
    });
  }

  async findOne(id: number): Promise<DetalleVenta> {
    const detalle = await this.detalleRepo.findOne({
      where: { id_detalle_venta: id },
      relations: ['producto', 'venta'],
    });
    if (!detalle) {
      throw new NotFoundException(`Detalle de venta con ID ${id} no encontrado.`);
    }
    return detalle;
  }
}
