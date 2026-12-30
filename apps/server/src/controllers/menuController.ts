import { Get, Route, SuccessResponse } from "tsoa";

import { menuService, type MenuCategoryResponse } from "../services/menuService.ts";

@Route("menu")
export class MenuController {
  @Get()
  @SuccessResponse(200)
  async getMenu(): Promise<MenuCategoryResponse[]> {
    return menuService.getMenu();
  }
}
