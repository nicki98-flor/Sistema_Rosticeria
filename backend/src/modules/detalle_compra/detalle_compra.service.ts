import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DetalleCompra } from './detalle_compra.entity';

@Injectable()
export class DetalleCompraService {
  constructor(
    @InjectRepository(DetalleCompra)
    private readonly detalleRepo: Repository<DetalleCompra>,
  ) {}

  async findByCompra(idCompra: number): Promise<DetalleCompra[]> {
    return this.detalleRepo.find({
      where: { id_compra: idCompra },
      relations: ['producto'],
    });
  }

  async findOne(id: number): Promise<DetalleCompra> {
    const detalle = await this.detalleRepo.findOne({
      where: { id_detalle_compra: id },
      relations: ['producto', 'compra'],
    });
    if (!detalle) {
      throw new NotFoundException(`Detalle de compra con ID ${id} no encontrado.`);
    }
    return detalle;
  }
}
