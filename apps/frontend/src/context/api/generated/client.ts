/* eslint-disable */
/* tslint:disable */
// @ts-nocheck
/*
 * ---------------------------------------------------------------
 * ## THIS FILE WAS GENERATED VIA SWAGGER-TYPESCRIPT-API        ##
 * ##                                                           ##
 * ## AUTHOR: acacode                                           ##
 * ## SOURCE: https://github.com/acacode/swagger-typescript-api ##
 * ---------------------------------------------------------------
 */

export interface ListingDto {
  /** @format uuid */
  id: string;
  /** @format uuid */
  productId: string;
  marketplace: "OZON" | "WB";
  externalId: string;
}

export interface ProductDto {
  /** @format uuid */
  id: string;
  name: string;
  listings: ListingDto[];
}

export interface ReceiptDto {
  /** @format uuid */
  id: string;
  /** @format date */
  date: string;
  /** @min 1 */
  quantity: number;
  /** @format uuid */
  productId: string;
  /**
   * Целое число копеек
   * @min 0
   */
  unitCost: number;
  name: string;
  totalCost: number;
}

export interface BreakdownDto {
  COMMISSION: number;
  LOGISTICS: number;
  ADVERTISING: number;
}

export interface ExpenseDto {
  /** @format uuid */
  id: string;
  category: "COMMISSION" | "LOGISTICS" | "ADVERTISING";
  /**
   * Целое число копеек
   * @min 0
   */
  amount: number;
  source: "MANUAL" | "MARKETPLACE";
  state: "COUNTED" | "REVIEW" | "DUPLICATE";
  /** @format uuid */
  matchedExpenseId: string | null;
  /** @format uuid */
  saleId: string;
}

export interface AllocationDto {
  /** @format uuid */
  receiptId: string;
  /** @format date */
  date: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
}

export interface SaleDto {
  revenue: number;
  cost: number;
  expenseTotal: number;
  breakdown: BreakdownDto;
  profit: number;
  marginPercent: number | null;
  expensePercent: number | null;
  salesWithPartialExpenses: number;
  expensesToReview: number;
  salesWithoutExpenses: number;
  /** @format uuid */
  productId: string;
  name: string;
  expenseStatus: "WAITING" | "PARTIAL" | "CONFIRMED";
  /** @format uuid */
  id: string;
  /** @format uuid */
  listingId: string;
  marketplace: "OZON" | "WB";
  /** @format date */
  date: string;
  quantity: number;
  unitPrice: number;
  expenses: ExpenseDto[];
  allocations: AllocationDto[];
}

export interface LotDto {
  /** @format uuid */
  id: string;
  /** @format date */
  date: string;
  /** @min 1 */
  quantity: number;
  /** @format uuid */
  productId: string;
  /**
   * Целое число копеек
   * @min 0
   */
  unitCost: number;
  remaining: number;
  value: number;
}

export interface InventoryDto {
  /** @format uuid */
  productId: string;
  name: string;
  quantity: number;
  value: number;
  lots: LotDto[];
}

export interface MetricsDto {
  revenue: number;
  cost: number;
  expenseTotal: number;
  breakdown: BreakdownDto;
  profit: number;
  marginPercent: number | null;
  expensePercent: number | null;
  salesWithPartialExpenses: number;
  expensesToReview: number;
  salesWithoutExpenses: number;
}

export interface ProductMetrics {
  revenue: number;
  cost: number;
  expenseTotal: number;
  breakdown: BreakdownDto;
  profit: number;
  marginPercent: number | null;
  expensePercent: number | null;
  salesWithPartialExpenses: number;
  expensesToReview: number;
  salesWithoutExpenses: number;
  /** @format uuid */
  productId: string;
  name: string;
}

export interface PlatformMetrics {
  revenue: number;
  cost: number;
  expenseTotal: number;
  breakdown: BreakdownDto;
  profit: number;
  marginPercent: number | null;
  expensePercent: number | null;
  salesWithPartialExpenses: number;
  expensesToReview: number;
  salesWithoutExpenses: number;
  marketplace: "OZON" | "WB";
}

export interface ReportDto {
  summary: MetricsDto;
  products: ProductMetrics[];
  marketplaces: PlatformMetrics[];
  inventory: InventoryDto[];
  sales: SaleDto[];
}

export interface ConflictDto {
  code: "STOCK_DEFICIT" | "ID_CONFLICT" | "RECONCILIATION_CONFLICT";
  message: string;
  /** @format uuid */
  productId?: string;
  /** @format date */
  date?: string;
  missing?: number;
}

export interface CreateReceipt {
  /** @format uuid */
  id: string;
  /** @format date */
  date: string;
  /** @min 1 */
  quantity: number;
  /** @format uuid */
  productId: string;
  /**
   * Целое число копеек
   * @min 0
   */
  unitCost: number;
}

export interface Identifier {
  /** @format uuid */
  id: string;
}

export interface CreateSale {
  /** @format uuid */
  id: string;
  /** @format date */
  date: string;
  /** @min 1 */
  quantity: number;
  /** @format uuid */
  listingId: string;
  /**
   * Целое число копеек
   * @min 0
   */
  unitPrice: number;
}

export interface CreateExpense {
  /** @format uuid */
  id: string;
  category: "COMMISSION" | "LOGISTICS" | "ADVERTISING";
  /**
   * Целое число копеек
   * @min 0
   */
  amount: number;
}

export interface ResolveExpense {
  /** @format uuid */
  matchedExpenseId: string;
  decision: "DUPLICATE" | "SEPARATE";
}

export interface ConfirmExpenses {
  /** UUID всех строк расходов, включая исключённые */
  expenseIds: string[];
}

export type QueryParamsType = Record<string | number, any>;
export type ResponseFormat = keyof Omit<Body, "body" | "bodyUsed">;

export interface FullRequestParams extends Omit<RequestInit, "body"> {
  /** set parameter to `true` for call `securityWorker` for this request */
  secure?: boolean;
  /** request path */
  path: string;
  /** content type of request body */
  type?: ContentType;
  /** query params */
  query?: QueryParamsType;
  /** format of response (i.e. response.json() -> format: "json") */
  format?: ResponseFormat;
  /** request body */
  body?: unknown;
  /** base url */
  baseUrl?: string;
  /** request cancellation token */
  cancelToken?: CancelToken;
}

export type RequestParams = Omit<
  FullRequestParams,
  "body" | "method" | "query" | "path"
>;

export interface ApiConfig<SecurityDataType = unknown> {
  baseUrl?: string;
  baseApiParams?: Omit<RequestParams, "baseUrl" | "cancelToken" | "signal">;
  securityWorker?: (
    securityData: SecurityDataType | null,
  ) => Promise<RequestParams | void> | RequestParams | void;
  customFetch?: typeof fetch;
}

export interface HttpResponse<D extends unknown, E extends unknown = unknown>
  extends Response {
  data: D;
  error: E;
}

type CancelToken = Symbol | string | number;

export enum ContentType {
  Json = "application/json",
  JsonApi = "application/vnd.api+json",
  FormData = "multipart/form-data",
  UrlEncoded = "application/x-www-form-urlencoded",
  Text = "text/plain",
}

export class HttpClient<SecurityDataType = unknown> {
  public baseUrl: string = "";
  private securityData: SecurityDataType | null = null;
  private securityWorker?: ApiConfig<SecurityDataType>["securityWorker"];
  private abortControllers = new Map<CancelToken, AbortController>();
  private customFetch = (...fetchParams: Parameters<typeof fetch>) =>
    fetch(...fetchParams);

  private baseApiParams: RequestParams = {
    credentials: "same-origin",
    headers: {},
    redirect: "follow",
    referrerPolicy: "no-referrer",
  };

  constructor(apiConfig: ApiConfig<SecurityDataType> = {}) {
    Object.assign(this, apiConfig);
  }

  public setSecurityData = (data: SecurityDataType | null) => {
    this.securityData = data;
  };

  protected encodeQueryParam(key: string, value: any) {
    const encodedKey = encodeURIComponent(key);
    return `${encodedKey}=${encodeURIComponent(typeof value === "number" ? value : `${value}`)}`;
  }

  protected addQueryParam(query: QueryParamsType, key: string) {
    return this.encodeQueryParam(key, query[key]);
  }

  protected addArrayQueryParam(query: QueryParamsType, key: string) {
    const value = query[key];
    return value.map((v: any) => this.encodeQueryParam(key, v)).join("&");
  }

  protected toQueryString(rawQuery?: QueryParamsType): string {
    const query = rawQuery || {};
    const keys = Object.keys(query).filter(
      (key) => "undefined" !== typeof query[key],
    );
    return keys
      .map((key) =>
        Array.isArray(query[key])
          ? this.addArrayQueryParam(query, key)
          : this.addQueryParam(query, key),
      )
      .join("&");
  }

  protected addQueryParams(rawQuery?: QueryParamsType): string {
    const queryString = this.toQueryString(rawQuery);
    return queryString ? `?${queryString}` : "";
  }

  private contentFormatters: Record<ContentType, (input: any) => any> = {
    [ContentType.Json]: (input: any) =>
      input !== null && (typeof input === "object" || typeof input === "string")
        ? JSON.stringify(input)
        : input,
    [ContentType.JsonApi]: (input: any) =>
      input !== null && (typeof input === "object" || typeof input === "string")
        ? JSON.stringify(input)
        : input,
    [ContentType.Text]: (input: any) =>
      input !== null && typeof input !== "string"
        ? JSON.stringify(input)
        : input,
    [ContentType.FormData]: (input: any) => {
      if (input instanceof FormData) {
        return input;
      }

      return Object.keys(input || {}).reduce((formData, key) => {
        const property = input[key];
        formData.append(
          key,
          property instanceof Blob
            ? property
            : typeof property === "object" && property !== null
              ? JSON.stringify(property)
              : `${property}`,
        );
        return formData;
      }, new FormData());
    },
    [ContentType.UrlEncoded]: (input: any) => this.toQueryString(input),
  };

  protected mergeRequestParams(
    params1: RequestParams,
    params2?: RequestParams,
  ): RequestParams {
    return {
      ...this.baseApiParams,
      ...params1,
      ...(params2 || {}),
      headers: {
        ...(this.baseApiParams.headers || {}),
        ...(params1.headers || {}),
        ...((params2 && params2.headers) || {}),
      },
    };
  }

  protected createAbortSignal = (
    cancelToken: CancelToken,
  ): AbortSignal | undefined => {
    if (this.abortControllers.has(cancelToken)) {
      const abortController = this.abortControllers.get(cancelToken);
      if (abortController) {
        return abortController.signal;
      }
      return void 0;
    }

    const abortController = new AbortController();
    this.abortControllers.set(cancelToken, abortController);
    return abortController.signal;
  };

  public abortRequest = (cancelToken: CancelToken) => {
    const abortController = this.abortControllers.get(cancelToken);

    if (abortController) {
      abortController.abort();
      this.abortControllers.delete(cancelToken);
    }
  };

  public request = async <T = any, E = any>({
    body,
    secure,
    path,
    type,
    query,
    format,
    baseUrl,
    cancelToken,
    ...params
  }: FullRequestParams): Promise<HttpResponse<T, E>> => {
    const secureParams =
      ((typeof secure === "boolean" ? secure : this.baseApiParams.secure) &&
        this.securityWorker &&
        (await this.securityWorker(this.securityData))) ||
      {};
    const requestParams = this.mergeRequestParams(params, secureParams);
    const queryString = query && this.toQueryString(query);
    const payloadFormatter = this.contentFormatters[type || ContentType.Json];
    const responseFormat = format || requestParams.format;

    return this.customFetch(
      `${baseUrl || this.baseUrl || ""}${path}${queryString ? `?${queryString}` : ""}`,
      {
        ...requestParams,
        headers: {
          ...(requestParams.headers || {}),
          ...(type && type !== ContentType.FormData
            ? { "Content-Type": type }
            : {}),
        },
        signal:
          (cancelToken
            ? this.createAbortSignal(cancelToken)
            : requestParams.signal) || null,
        body:
          typeof body === "undefined" || body === null
            ? null
            : payloadFormatter(body),
      },
    ).then(async (response) => {
      const r = response as HttpResponse<T, E>;
      r.data = null as unknown as T;
      r.error = null as unknown as E;

      const responseToParse = responseFormat ? response.clone() : response;
      const data = !responseFormat
        ? r
        : await responseToParse[responseFormat]()
            .then((data) => {
              if (r.ok) {
                r.data = data;
              } else {
                r.error = data;
              }
              return r;
            })
            .catch((e) => {
              r.error = e;
              return r;
            });

      if (cancelToken) {
        this.abortControllers.delete(cancelToken);
      }

      if (!response.ok) throw data;
      return data;
    });
  };
}

/**
 * @title EXPIM
 * @version 1.0
 * @contact
 *
 * Суммы в копейках. Даты включительно. Для повторов используйте тот же UUID и тело операции.
 */
export class Api<
  SecurityDataType extends unknown,
> extends HttpClient<SecurityDataType> {
  products = {
    /**
     * No description
     *
     * @tags Reports
     * @name ReportsControllerProducts
     * @summary Каталог товаров с карточками площадок
     * @request GET:/products
     */
    reportsControllerProducts: (params: RequestParams = {}) =>
      this.request<ProductDto[], void>({
        path: `/products`,
        method: "GET",
        format: "json",
        ...params,
      }),
  };
  receipts = {
    /**
     * No description
     *
     * @tags Reports
     * @name ReportsControllerReceipts
     * @summary Поступления за период
     * @request GET:/receipts
     */
    reportsControllerReceipts: (
      query?: {
        /** @format date */
        to?: string;
        /** @format uuid */
        productId?: string;
        /** @format date */
        from?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<ReceiptDto[], void>({
        path: `/receipts`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Operations
     * @name OperationsControllerReceipt
     * @summary Добавить поступление
     * @request POST:/receipts
     */
    operationsControllerReceipt: (
      data: CreateReceipt,
      params: RequestParams = {},
    ) =>
      this.request<Identifier, void | ConflictDto>({
        path: `/receipts`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),
  };
  sales = {
    /**
     * No description
     *
     * @tags Reports
     * @name ReportsControllerSales
     * @summary Продажи с расходами и детализацией FIFO
     * @request GET:/sales
     */
    reportsControllerSales: (
      query?: {
        /** @format date */
        to?: string;
        /** @format uuid */
        productId?: string;
        /** @format date */
        from?: string;
        marketplace?: "OZON" | "WB";
      },
      params: RequestParams = {},
    ) =>
      this.request<SaleDto[], void>({
        path: `/sales`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Operations
     * @name OperationsControllerSale
     * @summary Добавить продажу
     * @request POST:/sales
     */
    operationsControllerSale: (data: CreateSale, params: RequestParams = {}) =>
      this.request<Identifier, void | ConflictDto>({
        path: `/sales`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Operations
     * @name OperationsControllerExpense
     * @summary Зарегистрировать расход по продаже
     * @request POST:/sales/{saleId}/expenses
     */
    operationsControllerExpense: (
      saleId: string,
      data: CreateExpense,
      params: RequestParams = {},
    ) =>
      this.request<Identifier, void | ConflictDto>({
        path: `/sales/${saleId}/expenses`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Operations
     * @name OperationsControllerResolve
     * @summary Решить, относятся ли две строки к одному расходу
     * @request POST:/sales/{saleId}/expenses/{expenseId}/resolve
     */
    operationsControllerResolve: (
      saleId: string,
      expenseId: string,
      data: ResolveExpense,
      params: RequestParams = {},
    ) =>
      this.request<Identifier, void | ConflictDto>({
        path: `/sales/${saleId}/expenses/${expenseId}/resolve`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Operations
     * @name OperationsControllerConfirm
     * @summary Подтвердить полноту проверенного набора расходов
     * @request POST:/sales/{saleId}/expenses/confirm
     */
    operationsControllerConfirm: (
      saleId: string,
      data: ConfirmExpenses,
      params: RequestParams = {},
    ) =>
      this.request<Identifier, void | ConflictDto>({
        path: `/sales/${saleId}/expenses/confirm`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),
  };
  inventory = {
    /**
     * No description
     *
     * @tags Reports
     * @name ReportsControllerInventory
     * @summary Остатки и их стоимость на конец дня
     * @request GET:/inventory
     */
    reportsControllerInventory: (
      query?: {
        /** @format date */
        to?: string;
        /** @format uuid */
        productId?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<InventoryDto[], void>({
        path: `/inventory`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),
  };
  analytics = {
    /**
     * No description
     *
     * @tags Reports
     * @name ReportsControllerAnalytics
     * @summary Финансовая аналитика, продажи за период и общий склад на конец периода
     * @request GET:/analytics
     */
    reportsControllerAnalytics: (
      query?: {
        /** @format date */
        to?: string;
        /** @format uuid */
        productId?: string;
        /** @format date */
        from?: string;
        marketplace?: "OZON" | "WB";
      },
      params: RequestParams = {},
    ) =>
      this.request<ReportDto, void>({
        path: `/analytics`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),
  };
}
