import { Body, Get, Patch, Path, Query, Route, Security, SuccessResponse } from "tsoa";

import { ADMIN_SCOPE, BEARER_AUTH, OIDC_AUTH } from "../lib/authentication.ts";
import {
  orderService,
  type OrderResponse,
  type UpdateOrderRequest,
} from "../services/orderService.ts";
import { userService } from "../services/userService.ts";

@Route("admin")
export class AdminController {
  @Get("users")
  @Security(OIDC_AUTH, [ADMIN_SCOPE])
  @Security(BEARER_AUTH, [ADMIN_SCOPE])
  @SuccessResponse(200)
  async listUsers(@Query() page?: number, @Query() limit?: number) {
    return userService.listUsers({
      ...(page !== undefined && { page }),
      ...(limit !== undefined && { limit }),
    });
  }

  @Get("orders")
  @Security(OIDC_AUTH, [ADMIN_SCOPE])
  @Security(BEARER_AUTH, [ADMIN_SCOPE])
  @SuccessResponse(200)
  async listOrders(
    @Query() status: "active" | "past",
    @Query() payment?: "paid" | "unpaid",
    @Query() readiness?: "ready" | "not-ready",
  ): Promise<OrderResponse[]> {
    return orderService.listOrders({
      status,
      ...(payment !== undefined && { payment }),
      ...(readiness !== undefined && { readiness }),
    });
  }

  @Patch("orders/{orderNumber}")
  @Security(OIDC_AUTH, [ADMIN_SCOPE])
  @Security(BEARER_AUTH, [ADMIN_SCOPE])
  @SuccessResponse(200)
  async updateOrder(
    @Path() orderNumber: number,
    @Body() body: UpdateOrderRequest,
  ): Promise<OrderResponse> {
    return orderService.updateOrder(orderNumber, body);
  }
}
