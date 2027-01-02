import { Injectable } from "@nestjs/common";
import {
  createPageResult,
  type PagePagination,
  type PageResult,
} from "@logistics-decision-intelligence/querying";

import { PgDatabase } from "../../../../../../../shared/infra/persistence/pg-database.js";
import {
  RecommendationReadStore,
  type RecommendationListItem,
  type RecommendationSearchCriteria,
} from "../../../app/ports/recommendation-read-store.js";
import { RecommendationReadMapper } from "./mappers/recommendation-read.mapper.js";
import { searchRecommendationsPage } from "./queries/recommendation.search.queries.js";

@Injectable()
export class PgRecommendationReadStore extends RecommendationReadStore {
  constructor(private readonly database: PgDatabase) {
    super();
  }

  async search(
    criteria: RecommendationSearchCriteria,
    pagination: PagePagination,
  ): Promise<PageResult<RecommendationListItem>> {
    const rows = await this.database.exec(
      searchRecommendationsPage,
      RecommendationReadMapper.toSearchPageParams(criteria, pagination),
    );
    return createPageResult(
      pagination,
      RecommendationReadMapper.toListItems(rows),
      rows[0]?.totalItems ?? 0,
    );
  }
}
