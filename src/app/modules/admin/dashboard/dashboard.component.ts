import { ChangeDetectorRef, Component, OnInit, ViewChild } from "@angular/core";
import { DashbordService } from "app/core/dashbord/dashbord.service";
import { LocalStorageService } from "app/core/local/local-storage.service";

import {
  ApexAxisChartSeries,
  ApexChart,
  ApexDataLabels,
  ApexFill,
  ApexLegend,
  ApexOptions,
  ApexPlotOptions,
  ApexResponsive,
  ApexTitleSubtitle,
  ApexXAxis,
  ApexYAxis,
  ChartComponent,
} from "ng-apexcharts";
import { AmazonService } from "app/core/amazon/amazon.service";
import { ActivatedRoute } from "@angular/router";
import { environment } from "environments/environment";
import { FormBuilder, FormControl, FormGroup } from "@angular/forms";
import { User } from "app/core/user/user.types";
import { Constants } from "app/shared/constants";
import { UserSessionsService } from "app/core/session/user-sessions.service";
import { NavigationService } from "app/core/navigation/navigation.service";

export type ChartOptions = {
  series: ApexAxisChartSeries | number[]; // Pie chart uses number[]
  chart: ApexChart;
  dataLabels?: ApexDataLabels; // Optional for pie charts
  plotOptions?: ApexPlotOptions; // Optional for pie charts
  responsive: ApexResponsive[];
  xaxis?: ApexXAxis; // Optional for pie charts
  yaxis?: ApexYAxis; // Optional for bar charts
  legend: ApexLegend;
  fill?: ApexFill;
  title?: ApexTitleSubtitle; // Optional if not using a title
  labels?: string[]; // Add this property
  colors?: any; // Chart colors
};

export type ChartOptions2 = {
  series: ApexAxisChartSeries | number[]; // Pie chart uses number[]
  chart: ApexChart;
  dataLabels?: ApexDataLabels; // Optional for pie charts
  plotOptions?: ApexPlotOptions; // Optional for pie charts
  responsive: ApexResponsive[];
  xaxis?: ApexXAxis; // Optional for pie charts
  yaxis?: ApexYAxis; // Optional for bar charts
  legend: ApexLegend;
  fill?: ApexFill;
  title?: ApexTitleSubtitle; // Optional if not using a title
  labels?: string[]; // Add this property
  colors?: any;
};

export type ChartOptions3 = {
  series: ApexAxisChartSeries | number[]; // Pie chart uses number[]
  chart: ApexChart;
  dataLabels?: ApexDataLabels; // Optional for pie charts
  plotOptions?: ApexPlotOptions; // Optional for pie charts
  responsive: ApexResponsive[];
  xaxis?: ApexXAxis; // Optional for pie charts
  legend: ApexLegend;
  fill?: ApexFill;
  title?: ApexTitleSubtitle; // Optional if not using a title
  labels?: string[]; // Add this property
};

export type ChartOptions4 = {
  series: ApexAxisChartSeries;
  chart: ApexChart;
  dataLabels: ApexDataLabels;
  plotOptions: ApexPlotOptions;
  responsive: ApexResponsive[];
  xaxis: ApexXAxis;
  legend: ApexLegend;
  fill: ApexFill;
  title: ApexTitleSubtitle;
};

@Component({
  standalone: false,
  selector: "app-dashboard",
  templateUrl: "./dashboard.component.html",
  styleUrls: ["./dashboard.component.scss"],
})
export class DashboardComponent implements OnInit {
  @ViewChild("chart") chart: ChartComponent;
  public chartOptions: Partial<ChartOptions>;
  public chartOptions2: Partial<ChartOptions2>;
  public chartOptions3: Partial<ChartOptions3>;
  public chartOptions4: Partial<ChartOptions4>;
  chartVisitors: ApexOptions;
  public chartOptions5: Partial<ChartOptions2>;
  public chartOptions6: Partial<any>;
  public chartOptions7: Partial<any>;
  public chartOptions8: Partial<any>;

  sellerInfo: any = {};
  isLoading = true;
  userActivity: number;
  isSuperAdmin: boolean;
  isPremisesUser: boolean;
  permission: any;
  data: any;
  imagePath = environment.uploadPath;
  sellers: User[] = [];
  numberOfSellers: number;
  authorizedSeller: number;
  sellerStores: Array<any> = [];
  form: FormGroup;
  authData: any;
  isCustomerAuthorized: boolean = false;
  selectedMarketPlace: any = "";
  marcketPlaceConfirmation: FormGroup;
  noAuthorised: any;
  storeDetailsList: any;
  selectedMarketplaceId: string;
  allMarketplaces = Constants.amazonMarketplaces;
  amazonAuthorizedCount: any;
  totalStoreCount: any;
  amazonAuthorizedPercentage: any;
  isLoadingSellerWiseInventoryCount: boolean = true;
  isLoadBarChart: boolean = true;
  totalSellerWiseInventoryCounts: any;
  range = new FormGroup({
    startDate: new FormControl(),
    endDate: new FormControl(),
  });
  range1 = new FormGroup({
    start_date: new FormControl(),
    end_date: new FormControl(),
  });
  chartData: any[] = [];
  inventoryData: any;
  searchQry: any;
  tmpQry: object = {};
  startDate = new FormControl(new Date());
  endDate: FormControl = new FormControl(new Date());
  isFullfilmentLoading: boolean = false;
  isLoadingProductTypeChartData: boolean = true;
  isLoadingBrandsBarChart: boolean = true;
  isLoadingBrandsBarChart2: boolean = true;
  isLoadingBrandsBarChart3: boolean = true;
  isLoadingBrandsBarChart5: boolean = true;
  defaultColorsForCharts = [
    {
      amazon: "#ffce30",
    },
    { eBay: "#f794c6" },
  ];
  sellerInventoryCount: any;
  sellerInventoryDateWiseCount: any;
  isRouteImpornated: boolean = false;
  imageError = false;

  constructor(
    private route: ActivatedRoute,
    private _changeDetectorRef: ChangeDetectorRef,
    private _localService: LocalStorageService,
    private _dashboardService: DashbordService,
    private fb: FormBuilder,
    private _amazonService: AmazonService,
    private _userSessionService: UserSessionsService,
    private _navigationService: NavigationService,
  ) {
    this.sellerInfo = this._localService.getItem("user");
    this.isSuperAdmin = this.sellerInfo.isSuperAdmin;
    this.isPremisesUser = !!this.sellerInfo?.isPremisesUser;
    this._userSessionService.currentSellerId$.subscribe((data) => {
      if (data) {
        this.isRouteImpornated = true;
        this.sellerInfo = this._userSessionService.getCurrentUser();
        this.isSuperAdmin = this.sellerInfo.isSuperAdmin;
        this.isPremisesUser = !!this.sellerInfo?.isPremisesUser;
      }
    });

    /* For Bar-chart */
    this.chartOptions3 = {
      series: [],
      chart: {
        type: "treemap",
        height: 350,
      },
      plotOptions: {
        treemap: {
          distributed: true,
          enableShades: false,
        },
      },
      responsive: [
        {
          breakpoint: 480,
          options: {
            chart: {
              width: 300,
            },
            legend: {
              position: "bottom",
            },
          },
        },
      ],
      legend: {
        position: "right",
        offsetY: 40,
      },
    };
    /* For Fulfillment Type Chart - Red-Orange Theme */
    this.chartOptions = {
      series: [
        {
          name: "Count",
          data: [],
        },
      ],
      chart: {
        type: "bar",
        height: 280,
        toolbar: {
          show: false,
        },
      },
      colors: ["#EF4444", "#F97316"], // Red-Orange shades
      plotOptions: {
        bar: {
          horizontal: false,
          columnWidth: "25%",
          borderRadius: 4,
          borderRadiusApplication: "end",
        },
      },
      dataLabels: {
        enabled: true,
        formatter: (val: number): string => `${val}`,
      },
      xaxis: {
        categories: [],
        labels: {
          style: {
            fontSize: "12px",
          },
        },
      },
      yaxis: {
        labels: {
          formatter: (val: number): string => `${val}`,
        },
      },
      responsive: [
        {
          breakpoint: 480,
          options: {
            chart: {
              width: 300,
            },
            legend: {
              position: "bottom",
            },
          },
        },
      ],
      legend: {
        show: false,
      },
    };
    /* For Product Type Chart - Emerald Theme */
    this.chartOptions2 = {
      series: [], // Data will be set dynamically
      chart: {
        type: "donut",
        height: 280,
      },
      colors: ["#22C55E", "#84CC16"], // Green-Lime shades
      plotOptions: {
        pie: {
          donut: {
            size: "55%", // Thinner ring
          },
        },
      },
      labels: [], // Categories for the pie chart
      responsive: [
        {
          breakpoint: 480,
          options: {
            chart: {
              width: 300,
            },
            legend: {
              position: "bottom",
            },
          },
        },
      ],
      legend: {
        position: "right",
        offsetY: 40,
        labels: {
          colors: "#000",
          useSeriesColors: true,
        },
      },
    };
    /* For Bar-chart */
    this.chartOptions4 = {
      series: [
        {
          name: "-",
          data: [],
        },
        {
          name: "",
          data: [],
        },
        {
          name: "",
          data: [],
        },
        {
          name: "",
          data: [],
        },
      ],
      chart: {
        type: "bar",
        height: 350,
        stacked: true,
        toolbar: {
          show: true,
        },
        zoom: {
          enabled: true,
        },
      },
      responsive: [
        {
          breakpoint: 480,
          options: {
            legend: {
              position: "bottom",
              offsetX: -10,
              offsetY: 0,
            },
          },
        },
      ],
      plotOptions: {
        bar: {
          horizontal: false,
        },
      },
      xaxis: {
        type: "category",
        categories: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
      },
      legend: {
        position: "right",
        offsetY: 40,
      },
      fill: {
        opacity: 1,
      },
    };
    /* For Total Products Chart - Yellow-Gold Theme */
    this.chartOptions5 = {
      series: [
        {
          name: "Products",
          data: [],
        },
      ],
      chart: {
        type: "bar",
        height: 280,
        toolbar: {
          show: false,
        },
      },
      colors: ["#EAB308", "#F59E0B"], // Yellow-Gold shades
      plotOptions: {
        bar: {
          horizontal: true,
          columnWidth: "8%",
          borderRadius: 4,
          borderRadiusApplication: "end",
        },
      },
      dataLabels: {
        enabled: true,
        formatter: (val: number): string => `${val}`,
      },
      xaxis: {
        categories: [],
        labels: {
          style: {
            fontSize: "12px",
          },
        },
      },
      yaxis: {
        labels: {
          style: {
            fontSize: "12px",
          },
        },
      },
      responsive: [
        {
          breakpoint: 480,
          options: {
            chart: {
              width: 300,
            },
          },
        },
      ],
      legend: {
        show: false,
      },
    };
    this.chartOptions6 = {
      series: [
        {
          data: [],
        },
      ],
      chart: {
        type: "bar",
        height: 350,
      },
      colors: ["#1e3a8a"],
      plotOptions: {
        bar: {
          borderRadius: 4,
          borderRadiusApplication: "end",
          horizontal: true,
        },
      },
      dataLabels: {
        enabled: true,
      },
      legend: {
        show: true,
      },
      xaxis: {
        categories: [],
      },
    };
    this.chartOptions7 = {
      series: [
        {
          data: [],
        },
      ],
      chart: {
        type: "bar",
        height: 350,
      },
      colors: ["#1e3a8a"],
      plotOptions: {
        bar: {
          borderRadius: 4,
          borderRadiusApplication: "end",
          horizontal: true,
        },
      },
      dataLabels: {
        enabled: true,
      },
      legend: {
        show: true,
      },
      xaxis: {
        categories: [],
      },
    };
    this.chartOptions8 = {
      series: [
        {
          name: "White Label",
          data: this.mergeProductData("white-label"),
        },
        {
          name: "Retail",
          data: this.mergeProductData("retail"),
        },
      ],
      chart: {
        height: 350,
        type: "line",
        dropShadow: {
          enabled: true,
          color: "#000",
          top: 18,
          left: 7,
          blur: 10,
          opacity: 0.5,
        },
        zoom: {
          enabled: false,
        },
        toolbar: {
          show: false,
        },
      },
      colors: ["#77B6EA", "#545454"],
      dataLabels: {
        enabled: true,
      },
      stroke: {
        curve: "smooth",
      },
      title: {
        text: "Average High & Low Temperature",
        align: "left",
      },
      grid: {
        borderColor: "#e7e7e7",
        row: {
          colors: ["#f3f3f3", "transparent"], // takes an array which will be repeated on columns
          opacity: 0.5,
        },
      },
      markers: {
        size: 1,
      },
      xaxis: {
        categories: [
          "Electronics",
          "Clothing",
          "Books",
          "Toys",
          "Home Appliances",
          "Grocery",
          "Beauty",
          "Sports",
          "Automotive",
          "Food",
          "Books",
          "Health",
          "Furniture",
          "Jewelry",
          "Pets",
          "Books1",
        ],
        title: {
          text: "Month",
        },
      },
      yaxis: {
        title: {
          text: "Temperature",
        },
        min: 5,
      },
      legend: {
        position: "top",
        horizontalAlign: "right",
        floating: true,
        offsetY: -25,
        offsetX: -5,
      },
    };
  }

  ngOnInit(): void {
    this._navigationService.sellerRoleData$.subscribe((data) => {
      this.permission = this._navigationService.getPermissionByRoute(
        data,
        "/dashboard",
      );
    });
    this._navigationService.userRoleData.subscribe((data) => {
      if (!this.permission || !Object.keys(this.permission).length) {
        this.permission = this._navigationService.getPermissionByRoute(
          data,
          "/dashboard",
        );
      }
    });
    if (this.isSuperAdmin || this.isPremisesUser) {
      this.getDashboardStatistics();
      this._dashboardService
        .getSellerBaseInventoryCount()
        .subscribe((response: any) => {
          this.sellerInventoryCount = response.data;
          this._prepareChartData();
        });

      this._dashboardService.getSellerAndDateBaseInventoryCount().subscribe(
        (response: any) => {
          this.sellerInventoryDateWiseCount = Array.isArray(response.data)
            ? response.data
            : [];

          this.sellerInventoryDateWiseCount.forEach((seller: any) => {
            // Assuming seller.date is an array of dates, and seller.totalCount is an array of corresponding counts
            seller.chartConfig = {
              chart: {
                animations: {
                  enabled: false,
                },
                fontFamily: "inherit",
                foreColor: "inherit",
                height: "100%",
                type: "area", // Type of chart (area chart in this case)
                sparkline: {
                  enabled: true, // Enables sparkline for smaller charts
                },
              },
              colors: ["#0EA5E9"], // Chart color
              fill: {
                colors: ["#0EA5E9"], // Sky-400l color for the area chart
                opacity: 0.5, // Opacity of the fill
              },
              series: [
                {
                  name: seller.sellerName, // Series name is the seller's name
                  data: seller.totalCount, // Data for the series (inventory counts)
                },
              ],
              stroke: {
                curve: "smooth", // Smooth line stroke
              },
              tooltip: {
                followCursor: true, // Tooltip follows the cursor
                theme: "dark", // Dark theme for the tooltip
              },
              xaxis: {
                type: "category", // Category type for x-axis (date-based)
                categories: seller.date, // X-axis categories (array of dates)
              },
              yaxis: {
                labels: {
                  formatter: (val): string => val.toString(), // Format the Y-axis labels
                },
                min: 0, // Start the Y-axis at 0
                max: Math.max(43) + 1000, // Set the maximum Y value based on the totalCount
              },
            };
          });
        },

        (error) => {
          console.error("Error fetching data", error);
        },
      );

      // this.fetchAuthorizedStoreCounts()
    } else {
      this.route.queryParams.subscribe((params) => {
        this.handleQueryParams(params);
      });
      this.fetchSellerWiseTotalInventoryCounts();
      this.fetchAndProcessChartData(this.sellerInfo.id);
      this.getDashboardStatisticsForrStockOfTopBrands(this.sellerInfo.id);
      this.getDashboardStatisticsForrStockOfTopBrandsForLeastStocks(
        this.sellerInfo.id,
      );
      this.getInventoryStaticstForProductType(this.sellerInfo.id);
      this.fetchAndProcessInventoryChartData();
      this.fetchAndProcessProductTypeChartData();
      this.endDateSelection();
      // this.isCustomerAuthorized = this.sellerInfo?.seller_Stores.filter(x => x.is_amazon_authorized === true).length > 0 ? true : false;
      // this.noAuthorised = this.sellerInfo?.seller_Stores.filter(x => x.is_amazon_authorised === undefined);
      const storedMarketplaceId = localStorage.getItem("selected-marketplace");
      if (storedMarketplaceId) {
        this.selectedMarketplaceId = storedMarketplaceId;
      }
      // this.initForm();
    }
  }
  mergeProductData(productType: string): number[] {
    const data = {
      retail: {
        Electronics: 0,
        Clothing: 0,
        Books: 0,
        Toys: 0,
        "Home Appliances": 0,
        Grocery: 150,
        Beauty: 0,
        Sports: 0,
        Automotive: 0,
        Food: 0,
        Books1: 0,
        Health: 0,
        Furniture: 0,
        Jewelry: 0,
        Pets: 0,
      },
      "white-label": {
        Electronics: 0,
        Clothing: 0,
        Books: 0,
        Toys: 0,
        "Home Appliances": 0,
        Grocery: 0,
        Beauty: 0,
        Sports: 0,
        Automotive: 0,
        Food: 0,
        Books1: 0,
        Health: 0,
        Furniture: 0,
        Jewelry: 0,
        Pets: 0,
      },
    };

    // Get the appropriate product data based on the productType (retail or white-label)
    const productData = data[productType];

    // Get all product types (categories) for consistency in both series
    const categories = [
      "Electronics",
      "Clothing",
      "Books",
      "Toys",
      "Home Appliances",
      "Grocery",
      "Beauty",
      "Sports",
      "Automotive",
      "Food",
      "Books",
      "Health",
      "Furniture",
      "Jewelry",
      "Pets",
      "Books1",
    ];

    // Map the product data to match the order of categories and default to 0 if the product doesn't exist
    return categories.map((category) => productData[category] || 0);
  }
  getDashboardStatistics(): any {
    return this._dashboardService.getDashboardStatistics().subscribe({
      next: (payload: any) => {
        this.isLoading = false;
        const sellers = Array.isArray(payload?.data?.sellers)
          ? payload.data.sellers
          : [];
        this.numberOfSellers = sellers.length;
        this.sellers = sellers.slice(0, 4);
        this.authorizedSeller =
          sellers.filter((seller: any) =>
            seller?.seller_stores?.some((store) => store?.is_amazon_authorized),
          )?.length ?? 0;

        this.amazonAuthorizedPercentage = this.calculatePercentage(
          this.authorizedSeller,
        );

        this._changeDetectorRef.markForCheck();
      },
      error: ({ error }) => {
        this.sellers = [];
      },
    });
  }

  getInventoryStaticstForProductType(seller_id: string): any {
    return this._dashboardService
      .getSellerInventoryStatisticforProductType(seller_id)
      .subscribe({
        next: (payload: any) => {
          const productData = Array.isArray(payload?.data) ? payload.data : [];

          const categories = productData.map(
            (item: any) => item?.product_type ?? "Unknown",
          );

          const firstItem = productData[0] ?? {};

          const series = Object.keys(firstItem)
            .filter((key) => key !== "product_type")
            .map((key) => ({
              name: key,
              data: productData.map((item: any) => item?.[key] ?? 0),
            }));

          this.chartOptions8 = {
            ...this.chartOptions8,
            series,
            xaxis: {
              ...this.chartOptions8?.xaxis,
              categories,
            },
          };

          this.isLoadingBrandsBarChart3 = false;
          this._changeDetectorRef.markForCheck();
        },
        error: ({ error }) => {
          console.log("error: ", error);
          this.isLoadingBrandsBarChart3 = false;
        },
      });
  }

  getDashboardStatisticsForrStockOfTopBrands(seller_id: string): any {
    return this._dashboardService
      .getSellerInventoryStatisticForBrandsStock(seller_id)
      .subscribe({
        next: (payload: any) => {
          this.isLoadingBrandsBarChart = true;

          const brands = payload.data.map((item: any) => item.brand);
          const stockCounts = payload.data.map((item: any) => item.totalStock);

          // // Update the chart options
          this.chartOptions6.series[0] = { data: [] };
          this.chartOptions6.series[0].data = [...(stockCounts || [])];
          this.chartOptions6.xaxis.categories = [...(brands || [])];
          this.chartOptions6.colors = ["#0EA5E9"]; // Sky-500 premium
          this.isLoadingBrandsBarChart = false;
          this._changeDetectorRef.markForCheck();
        },
        error: ({ error }) => {
          console.log("error: ", error);
        },
      });
  }
  getDashboardStatisticsForrStockOfTopBrandsForLeastStocks(
    seller_id: string,
  ): any {
    return this._dashboardService
      .getSellerInventoryStatisticForBrandsStockWithLeastStock(seller_id)
      .subscribe({
        next: (payload: any) => {
          this.isLoadingBrandsBarChart2 = true;

          const brands = payload.data.map((item: any) => item.brand);
          const stockCounts = payload.data.map((item: any) => item.totalStock);

          // // Update the chart options
          this.chartOptions7.series[0] = { data: [] };
          this.chartOptions7.series[0].data = [...(stockCounts || [])];
          this.chartOptions7.xaxis.categories = [...(brands || [])];
          this.chartOptions7.colors = ["#7DD3FC"]; // Sky-300 for contrast
          this.isLoadingBrandsBarChart2 = false;
          this._changeDetectorRef.markForCheck();
        },
        error: ({ error }) => {
          console.log("error: ", error);
        },
      });
  }

  // Calculate the percentage
  calculatePercentage(count: number): number {
    const totalCount = this.numberOfSellers;
    if (totalCount === 0) {
      return 0; // Avoid division by zero
    }
    return (count / totalCount) * 100;
  }

  /**
   * The function `handleQueryParams` checks the query parameters and performs different actions based
   * on the presence of certain parameters.
   */
  handleQueryParams(params: any): any {
    if (Object.keys(params).length > 0) {
      if (params.spapi_oauth_code) {
        this.handleSpapiOauthCode(params);
      }
    } else {
      this.getCustomerAuthData();
    }
    this.getStoreDetails();
  }

  // Get customer's auth data from localstorage is customer not authorized with any marketplace then auto redirect to /authorization-workflow page
  getCustomerAuthData(): any {
    if (this.sellerInfo) {
      // this.isCustomerAuthorized = this.sellerInfo?.customer_Stores.filter(x => x.is_amazon_authorized === true).length > 0 ? true : false;;
      if (this.sellerInfo === null || !this.isCustomerAuthorized) {
        // this._router.navigate(['/authorization-workflow']);
      }
      this.sellerStores = this.sellerInfo.seller_Stores;
      // this.initForm();
    } else {
      // this._router.navigate(['/authorization-workflow']);
    }
  }

  handleSpapiOauthCode(params: any): any {
    this.isLoading = true;
    this._amazonService
      .exchangeLWAAuthorizationCode({
        selling_partner_id: params.selling_partner_id,
        spapi_oauth_code: params.spapi_oauth_code,
      })
      .subscribe({
        next: ({ data }) => {
          this.isLoading = false;
          this.updateAuthData(data);
          this._changeDetectorRef.markForCheck();
          this.getStoreDetails();
        },
        error: ({ error }) => {
          this.isCustomerAuthorized = false;
          this._changeDetectorRef.markForCheck();
        },
      });
  }

  updateAuthData(updatedData: any): any {
    this.sellerInfo = { ...this.sellerInfo, ...updatedData };
    this._userSessionService.setCurrentUser(this.sellerInfo);
    this.getCustomerAuthData();
  }

  // Form initiate
  initForm(): any {
    this.selectedMarketPlace =
      this._localService.getItem("selected-marketplace") ||
        (this.sellerStores && this.sellerStores.length > 0)
        ? this.sellerStores[0].marketplace_id
        : "";
    this.form = this.fb.group({
      selectedMarketplace: [this.selectedMarketPlace],
    });

    if (this._localService.getItem("selected-marketplace") === undefined) {
      this.form
        .get("selectedMarketplace")
        .setValue(
          this.sellerStores && this.sellerStores.length > 0
            ? this.sellerStores[0].marketplace_id
            : "",
        );
      this._localService.setItem(
        "selected-marketplace",
        this.form.get("selectedMarketplace").value,
      );
    } else {
      this.form
        .get("selectedMarketplace")
        .setValue(this._localService.getItem("selected-marketplace"));
    }
  }

  getStoreDetails(): void {
    const { sellerInfo } = this;
    // Get the store details by seller ID
    this._dashboardService
      .getAllStoreDetailsBySeller(sellerInfo.id)
      .subscribe((response: any) => {
        if (response.status === 200) {
          if (
            response?.data &&
            Array.isArray(response.data) &&
            response.data.length
          ) {
            // Check if any store has is_amazon_authorized = true
            this.isCustomerAuthorized = response?.data?.some(
              (portal: any) => portal.is_amazon_authorized,
            );
            // Map the response data to fit your display structure
            this.storeDetailsList = response.data.map((portal: any) => ({
              _id: portal._id,
              marketplace: portal.marketplace, // Use marketplace as the portal name
              aws_region: portal.aws_region, // Display region
              seller_central_url: portal.seller_central_url,
              marketplace_id: portal.marketplace_id,
              seller_id: portal.seller_id,
              is_amazon_authorized: portal.is_amazon_authorized,
              countryName: this.getMarketplaceName(portal.marketplace_id),
            }));
          }
        }
      });
  }

  getMarketplaceName(marketplaceId: string): string {
    const marketplace = this.allMarketplaces.find(
      (m) => m.id === marketplaceId,
    );
    return marketplace ? marketplace.countryName : "-";
  }

  // Store the selected marketplace in local storage
  onStoreSelect(store: any): void {
    this.selectedMarketplaceId = store.marketplace_id;
    localStorage.setItem("selected-marketplace", store.marketplace_id);
  }

  fetchSellerWiseTotalInventoryCounts(): void {
    const { sellerInfo } = this;
    this.isLoadingBrandsBarChart5 = true;
    this.isLoadingSellerWiseInventoryCount = true;
    this._dashboardService
      .getSellerInventoryDashboardData(sellerInfo.id)
      .subscribe(
        (response: any) => {
          this.totalSellerWiseInventoryCounts = response.data;
          this.chartOptions5.series = [
            {
              name: "Products",
              data: [
                this.totalSellerWiseInventoryCounts.inStockInventory,
                this.totalSellerWiseInventoryCounts.outOFStockInventory,
              ],
            },
          ];
          this.chartOptions5.colors = ["#EAB308", "#F59E0B"]; // Yellow-Gold
          this.chartOptions5.xaxis = {
            categories: ["In Stock", "Out of Stock"],
          };
          this.isLoadingBrandsBarChart5 = false;
          this.isLoadingSellerWiseInventoryCount = false;
        },

        (error) => {
          this.isLoadingSellerWiseInventoryCount = false;
          this.isLoadingBrandsBarChart5 = false;
        },
      );
  }

  // Start
  fetchAndProcessChartData(sellerId: string): void {
    this.isFullfilmentLoading = true;
    this._dashboardService.getFullfillmentData(sellerId).subscribe({
      next: (response) => {
        const fullfillmentData = response.data;

        this.processChartData(fullfillmentData);
      },
      error: (err) => {
        console.error("Error fetching fulfillment data:", err);

        // Handle errors by setting default chart data
        this.processChartData([]);
      },
      complete: () => {
        this.isFullfilmentLoading = false; // Hide loader after the data is processed
      },
    });
  }

  processChartData(fullfillmentData: any[]): void {
    const labels = ["FBM", "FBA"]; // Categories for bar chart
    const seriesData = [0, 0]; // Initialize counts for FBM and FBA

    // Check if fullfillmentData is valid
    if (fullfillmentData && fullfillmentData.length > 0) {
      // Iterate through the fulfillment data and update seriesData
      fullfillmentData.forEach((item) => {
        // Normalize fulfillmentType for comparison (to handle case and space mismatches)
        const fulfillmentType = item.fulfillmentType.trim().toUpperCase();
        const index = labels.indexOf(fulfillmentType);

        if (index > -1) {
          seriesData[index] = Number(item.count);
        }
      });
    }

    // Update chart options with the populated data for bar chart
    this.chartOptions.series = [
      {
        name: "Count",
        data: seriesData,
      },
    ];
    this.chartOptions.xaxis = {
      categories: labels,
    };
    this.chartOptions.colors = ["#EF4444", "#F97316"]; // Red-Orange
  }
  //end

  fetchAndProcessProductTypeChartData(): void {
    this.isLoadingProductTypeChartData = true;

    this._dashboardService.getProductTypeData(this.sellerInfo.id).subscribe({
      next: (response) => {
        const productTypeData = response?.data || {};

        this.processProductTypeChartData(productTypeData);
      },
      error: (err) => {
        console.error("Error fetching product type data:", err);

        this.processProductTypeChartData([]);
      },
    });
  }

  processProductTypeChartData(productTypeData: any[]): void {
    const labels = ["retail", "white label"]; // Categories for pie chart
    const seriesData = [0, 0]; // Initialize counts for retail and white label

    if (productTypeData && productTypeData.length > 0) {
      productTypeData.forEach((item) => {
        const productType = item.productType
          .trim()
          .toLowerCase()
          .replace("_", " ");
        const index = labels.indexOf(productType);
        if (index > -1) {
          seriesData[index] = Number(item.count);
        }
      });
    } else {
      seriesData[0] = 0;
      seriesData[1] = 0;
    }

    // Update chart options with the populated data
    this.chartOptions2.series = seriesData;
    this.chartOptions2.labels = labels;
    this.chartOptions2.colors = ["#22C55E", "#84CC16"]; // Green-Lime

    // Set isLoading to false once data is processed
    this.isLoadingProductTypeChartData = false;
  }

  // start
  fetchAndProcessInventoryChartData(): void {
    // Call the API to get fulfillment data
    this._dashboardService
      .getSellerInventoryData(this.sellerInfo.id)
      .subscribe({
        next: (response) => {
          const inventoryData = response?.data ?? []; // Renamed from marketplaceWiseData to inventoryData

          // Pass the fetched data to the processChartData method
          this.processInventoryChartData(inventoryData);
        },
        error: (err) => {
          console.error("Error fetching fulfillment data:", err);

          // Handle errors by setting default chart data
          this.processInventoryChartData({});
        },
      });
  }

  processInventoryChartData(inventoryData: any): void {
    // Dynamically define categories from inventoryData keys (e.g., 'amazon', 'eBay', etc.)
    const categories = Object.keys(inventoryData);
    const values = categories.map((category) => inventoryData[category] || 0); // Get the values for each category

    // Calculate the total inventory for percentage calculation
    const total = values.reduce((acc, value) => acc + value, 0);
    const percentages = values.map((value) =>
      total > 0 ? ((value / total) * 100).toFixed(2) : 0,
    );

    // Dynamically generate series data for the treemap, including colors
    const seriesData = categories.map((category, index) => ({
      name: category,
      data: [
        {
          x: `${category} - ${percentages[index]}%`, // Label with percentage
          y: values[index],
          // Assign a random color for each category
          fillColor: this.generateRandomColor(),
        },
      ],
    }));

    // Update the series with dynamically generated data
    this.chartOptions3.series = seriesData;
  }

  // Function to generate random color in HEX format
  generateRandomColor = (): string => {
    const letters = "0123456789ABCDEF";
    let color = "#";
    for (let i = 0; i < 6; i++) {
      color += letters[Math.floor(Math.random() * 16)];
    }
    return color;
  };
  // end

  // start
  processWeeklySellerInventoryChartData(
    inventory: any[],
    seriesFields: string[],
  ): void {
    // Check if inventory is defined and not empty
    if (inventory && inventory.length > 0) {
      // Initialize arrays for each day of the week
      const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

      // Create an object to store the counts for each series field
      const inventoryCountsByDay: { [key: string]: { [day: string]: number } } =
        {};

      // Initialize the inventoryCountsByDay object with empty counts for each series field
      seriesFields.forEach((field) => {
        inventoryCountsByDay[field] = {};
        daysOfWeek.forEach((day) => {
          inventoryCountsByDay[field][day] = 0;
        });
      });

      // Loop through the inventory to populate inventoryCountsByDay
      inventory.forEach((data) => {
        const inventoryDate = new Date(data.date);
        const dayOfWeek = daysOfWeek[inventoryDate.getDay()]; // Get the day of the week

        // Loop through each series field and increment the count for the corresponding day
        seriesFields.forEach((field) => {
          if (data[field] !== undefined) {
            inventoryCountsByDay[field][dayOfWeek] += data[field];
          }
        });
      });

      // Prepare the data for the chart
      const seriesData = seriesFields.map((field) => ({
        name: field,
        data: daysOfWeek.map((day) => inventoryCountsByDay[field][day] || 0),
      }));

      // Update the chartOptions4 series with the new data
      this.chartOptions4.series = seriesData;
      this.chartOptions4.xaxis.categories = daysOfWeek;

      // Mark for check to update the chart in the template
      this._changeDetectorRef.markForCheck();
    }
  }

  // Assuming you have a FormControl for startDate
  onDateChangeForBarChart(): void {
    this.searchQry = {};

    if (this.startDate.value) {
      // If the input is not empty, update the search value
      const tmpStart = new Date(this.startDate.value);
      this.searchQry["startDate"] = tmpStart;
    } else {
      // If the input is empty, set the value to the current date
      const currentDate = new Date();
      this.startDate.setValue(currentDate);
      this._changeDetectorRef.markForCheck();
    }

    //this.searchByDateAndDays();
  }

  endDateSelection(): void {
    // Set chartData to an empty array to show a blank chart
    this.chartData = [];

    let start: Date;
    // let end: Date;

    if (this.range.controls["startDate"].value) {
      start = new Date(this.range.controls["startDate"].value);
    } else {
      // If no start date is provided, set it to the start of the current week
      start = new Date();
      start.setDate(start.getDate() - start.getDay()); // Move to the start of the week
    }

    this.range.controls["startDate"].setValue(start);

    // Calculate the end date as one week from the start date
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    this.range.controls["endDate"].setValue(end);

    const tmpstart = this.range.controls["startDate"].value;
    const tmpEnd = this.range.controls["endDate"].value;

    // const sandeDate: string = tmpstart.toLocaleDateString().split('T')[0] + ' - ' + tmpEnd.toLocaleDateString().split('T')[0];
    const sandeDate: string =
      tmpstart.toDateString() + " - " + tmpEnd.toDateString();
    if (sandeDate) {
      this.isLoadBarChart = true;
      this.searchByDateAndDays(sandeDate);
    } else {
      this.isLoadBarChart = false;
    }
  }

  searchByDateAndDays(sandeDate: any): any {
    return this._dashboardService
      .getWeeklySellerInventoryData(sandeDate, this.sellerInfo?.id || "")
      .subscribe(
        (response) => {
          const inventory = Array.isArray(response?.data) ? response.data : [];
          this.inventoryData = inventory;

          // Safely extract keys from the first inventory item (if any), excluding 'date'
          const seriesFields =
            inventory.length > 0
              ? Object.keys(inventory[0] ?? {}).filter((key) => key !== "date")
              : [];

          // Process the data and populate the chart with dynamic seriesFields
          this.processWeeklySellerInventoryChartData(inventory, seriesFields);
          this._changeDetectorRef.markForCheck();
        },
        (error) => {
          this.isLoadBarChart = false;
          console.error("Error fetching data:", error);
        },
      );
  }

  private _prepareChartData(): void {
    const sellerNames = Array.isArray(this.sellerInventoryCount)
      ? this.sellerInventoryCount.map((item: any) => item?.sellerName ?? "")
      : [];

    const totalCounts = Array.isArray(this.sellerInventoryCount)
      ? this.sellerInventoryCount.map((item: any) => item?.totalCount ?? 0)
      : [];

    // Visitors
    this.chartVisitors = {
      chart: {
        animations: {
          speed: 400,
          animateGradually: {
            enabled: false,
          },
        },
        fontFamily: "inherit",
        foreColor: "inherit",
        width: "100%",
        height: "100%",
        type: "bar", // Updated to 'bar' for seller data visualization
        toolbar: {
          show: false,
        },
        zoom: {
          enabled: false,
        },
      },
      colors: ["#0EA5E9"], // Sky-500 premium bar color
      dataLabels: {
        enabled: true, // Enable data labels
        formatter: (val: number): string => `${val}`, // Format for data labels
        style: {
          colors: ["#0369A1"],
        },
      },
      fill: {
        colors: ["#0EA5E9"], // Sky-500 fill
        type: "gradient",
        gradient: {
          shade: "light",
          type: "vertical",
          shadeIntensity: 0.5,
          gradientToColors: ["#38BDF8"], // Sky-400 lighter
          inverseColors: false,
          opacityFrom: 0.9,
          opacityTo: 1,
          stops: [0, 100],
        },
      },
      grid: {
        show: true,
        borderColor: "#334155",
        padding: {
          top: 10,
          bottom: -40,
          left: 0,
          right: 0,
        },
        position: "back",
        xaxis: {
          lines: {
            show: true,
          },
        },
      },
      series: [
        {
          name: "Total Inventory", // Series label
          data: totalCounts, // Seller inventory counts
        },
      ],
      stroke: {
        width: 2,
      },
      // tooltip: {
      //   followCursor: true,
      //   theme: 'dark',
      //   x: {
      //     formatter: (value: string): string => `${value}`, // Tooltip for x-axis
      //   },
      //   y: {
      //     formatter: (value: number): string => `${value} items`, // Tooltip for y-axis
      //   },
      // },
      xaxis: {
        categories: sellerNames, // Seller names
        axisBorder: {
          show: false,
        },
        axisTicks: {
          show: false,
        },
        crosshairs: {
          stroke: {
            color: "#475569",
            dashArray: 0,
            width: 2,
          },
        },
        labels: {
          offsetY: -20,
          style: {
            colors: "#050505", // Default label color
            fontSize: "12px", // Adjust font size for readability
            fontWeight: "bold", // Normal weight for labels
          },
          // Optional: Rotate labels if they are long and not fitting
          rotate: 45, // Rotate labels to avoid overflow
        },
        tickAmount: 20,
        tooltip: {
          enabled: false,
        },
        type: "category", // x-axis type updated to 'category'
      },
      yaxis: {
        axisTicks: {
          show: false,
        },
        axisBorder: {
          show: false,
        },
        min: 0, // Start from 0
        tickAmount: 5,
        show: true,
        labels: {
          formatter: (value: number): string => `${value}`, // Format y-axis labels
        },
      },
    };
  }
  transformAvatarUrl(profileImgUrl: string): string {
    if (!profileImgUrl) {
      return profileImgUrl;
    }
    // Replace green background color with primary color
    return profileImgUrl.replace(/background=084f08/gi, "background=1e3a8a");
  }

  getInitials(): string {
    const first = this.sellerInfo.first_name?.charAt(0) || '';
    const last = this.sellerInfo.last_name?.charAt(0) || '';
    return (first + last).toUpperCase();
  }
}
