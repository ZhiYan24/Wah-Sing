import { Body, Controller, Post, Route, SuccessResponse } from "tsoa";

import {
  orderService,
  type CreateOrderRequest,
  type OrderResponse,
} from "../services/orderService.ts";

@Route("orders")
export class OrderController extends Controller {
  @Post()
  @SuccessResponse(201)
  async createOrder(@Body() body: CreateOrderRequest): Promise<OrderResponse> {
    this.setStatus(201);
    return orderService.createOrder(body);
  }
}
