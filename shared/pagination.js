/**
 * FEMS - Parses list query params and builds paginated API payloads.
 * Exports parsePagination, buildPaginatedResponse.
 */

function parsePagination(query, { defaultLimit = 10, maxLimit = 100 } = {}) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

function buildPaginatedResponse(rows, total, page, limit) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    data: rows,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    },
  };
}

async function paginatedQuery(poolQuery, countQuery, params, page, limit, offset) {
  const countResult = await poolQuery(countQuery, params);
  const total = parseInt(countResult.rows[0].count, 10);
  const dataResult = await poolQuery(
    `${poolQuery.toString().includes('SELECT') ? '' : ''}`,
    params
  );
  return { total, rows: dataResult.rows };
}

module.exports = { parsePagination, buildPaginatedResponse };
