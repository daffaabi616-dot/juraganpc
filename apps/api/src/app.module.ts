import { Module } from '@nestjs/common';
import { StoreService } from './store.ts';
import { BuildsController, CatalogController, PresetsController, PriceHistoryController } from './catalog.controllers.ts';
import {
  OrdersController,
  InventoryController,
  WarehousesController,
  UploadsController,
  PaymentsController,
  StatsController,
  CouponsController,
  NewsletterController,
} from './commerce.controllers.ts';
import { PurchaseOrdersController, SuppliersController } from './procurement.controllers.ts';
import { CustomersController } from './crm.controllers.ts';
import { ReportsController } from './reports.controllers.ts';
import { AuthController, ReportController, RootController } from './platform.controllers.ts';
import { SettingsController, StaffController } from './admin.controllers.ts';
import { NotificationsController } from './notifications.controller.ts';

@Module({
  controllers: [
    CatalogController,
    PresetsController,
    PriceHistoryController,
    BuildsController,
    OrdersController,
    InventoryController,
    WarehousesController,
    UploadsController,
    PaymentsController,
    StatsController,
    CouponsController,
    NewsletterController,
    SuppliersController,
    PurchaseOrdersController,
    CustomersController,
    ReportsController,
    AuthController,
    ReportController,
    RootController,
    SettingsController,
    StaffController,
    NotificationsController,
  ],
  providers: [StoreService],
})
export class AppModule {}
