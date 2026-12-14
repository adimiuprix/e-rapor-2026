import { Prisma, type PrismaClient } from "@prisma/client";

type ModelName =
  | "schoolSettings"
  | "teacher"
  | "student"
  | "subject"
  | "learningObjective"
  | "studentKktp"
  | "tpGrade"
  | "grade"
  | "kokurikulerProgram"
  | "kokurikulerScore"
  | "extracurricularBank"
  | "studentExtracurricular"
  | "attendanceSummary";

type RowRecord = Record<string, unknown> & { id: number };

interface MockStore {
  tables: Record<ModelName, RowRecord[]>;
  nextIds: Record<ModelName, number>;
}

const MODEL_NAMES: ModelName[] = [
  "schoolSettings",
  "teacher",
  "student",
  "subject",
  "learningObjective",
  "studentKktp",
  "tpGrade",
  "grade",
  "kokurikulerProgram",
  "kokurikulerScore",
  "extracurricularBank",
  "studentExtracurricular",
  "attendanceSummary",
];

const UNIQUE_FIELDS: Partial<Record<ModelName, string[]>> = {
  teacher: ["nip"],
  student: ["nis"],
  subject: ["code"],
};

const MODEL_DEFAULTS: Record<ModelName, () => Record<string, unknown>> = {
  schoolSettings: () => ({
    street: "",
    rt: "",
    rw: "",
    dusun: "",
    village: "",
    district: "",
    regency: "",
    province: "",
    postalCode: "",
    website: "",
    email: "",
    phase: "A",
    className: "1 (satu)",
    homeroomTeacherName: "",
    homeroomTeacherNip: "",
    reportPlace: "",
    reportDate: "",
    updatedAt: new Date(),
  }),
  teacher: () => ({
    homeroomClass: "",
    phone: "",
    email: "",
    createdAt: new Date(),
  }),
  student: () => ({
    nisn: "",
    nickname: "",
    religion: "Islam",
    birthPlace: "",
    birthDate: "",
    homeroomTeacherId: null,
    address: "",
    rt: "",
    rw: "",
    village: "",
    district: "",
    postalCode: "",
    parentName: "",
    fatherName: "",
    motherName: "",
    fatherJob: "",
    motherJob: "",
    parentAddress: "",
    parentVillage: "",
    parentDistrict: "",
    parentRegency: "",
    parentProvince: "",
    guardianName: "",
    guardianJob: "",
    guardianAddress: "",
    phone: "",
    createdAt: new Date(),
  }),
  subject: () => ({
    shortName: "",
    category: "Wajib",
    subGroup: "",
    sortOrder: 1,
    isActive: true,
    defaultKktpMin: 70,
    defaultKktpMax: 85,
  }),
  learningObjective: () => ({
    gradeLevel: 1,
    semester: "Ganjil",
    religion: "",
    description: "",
  }),
  studentKktp: () => ({
    kktpMin: 70,
    kktpMax: 85,
  }),
  tpGrade: () => ({
    dailyScore: 0,
    finalExamScore: 0,
    tpFinalScore: 0,
    updatedAt: new Date(),
  }),
  grade: () => ({
    teacherId: null,
    subjectCode: "",
    category: "Wajib",
    kktpMin: 70,
    kktpMax: 85,
    notes: "",
    createdAt: new Date(),
    updatedAt: new Date(),
  }),
  kokurikulerProgram: () => ({
    programType: "",
    theme: "",
    aspect: "",
    criteriaVeryGood: "",
    criteriaGood: "",
    criteriaFair: "",
    criteriaPoor: "",
    sortOrder: 1,
  }),
  kokurikulerScore: () => ({
    programId: null,
    dimension: "",
    aspect: "",
    level: "Baik",
    narrative: "",
    updatedAt: new Date(),
  }),
  extracurricularBank: () => ({
    predicate: "A",
    description: "",
    isDefault: false,
  }),
  studentExtracurricular: () => ({
    slotOrder: 1,
    predicate: "B",
    description: "",
    updatedAt: new Date(),
  }),
  attendanceSummary: () => ({
    sickDays: 0,
    permitDays: 0,
    absentDays: 0,
    homeroomNotes: "",
    extracurricular: "",
    parentResponse: "",
    promotionStatus: "",
    promotionTargetClass: "",
    updatedAt: new Date(),
  }),
};

declare global {
  var _mockPrismaStore: MockStore | undefined;
}

function getStore(): MockStore {
  if (!global._mockPrismaStore) {
    const tables = {} as Record<ModelName, RowRecord[]>;
    const nextIds = {} as Record<ModelName, number>;
    for (const model of MODEL_NAMES) {
      tables[model] = [];
      nextIds[model] = 1;
    }
    global._mockPrismaStore = { tables, nextIds };
  }
  return global._mockPrismaStore;
}

function cloneValue<T>(val: T): T {
  if (val instanceof Date) {
    return new Date(val.getTime()) as unknown as T;
  }
  if (Array.isArray(val)) {
    return val.map(cloneValue) as unknown as T;
  }
  if (val && typeof val === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      out[k] = cloneValue(v);
    }
    return out as T;
  }
  return val;
}

function knownError(code: string, message: string): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError(message, {
    code,
    clientVersion: "6.19.3",
  });
}

function matchesWhere(
  row: RowRecord,
  where?: Record<string, unknown>
): boolean {
  if (!where) return true;
  for (const [key, expected] of Object.entries(where)) {
    if (expected === undefined) continue;
    if (key === "AND" && Array.isArray(expected)) {
      if (!expected.every((sub) => matchesWhere(row, sub as Record<string, unknown>))) {
        return false;
      }
      continue;
    }
    if (key === "OR" && Array.isArray(expected)) {
      if (!expected.some((sub) => matchesWhere(row, sub as Record<string, unknown>))) {
        return false;
      }
      continue;
    }

    const actual = row[key];
    if (
      expected !== null &&
      typeof expected === "object" &&
      !(expected instanceof Date)
    ) {
      const cond = expected as Record<string, unknown>;
      if ("in" in cond && Array.isArray(cond.in)) {
        if (!cond.in.includes(actual)) return false;
        continue;
      }
      if ("equals" in cond) {
        if (actual !== cond.equals) return false;
        continue;
      }
    }

    if (actual !== expected) return false;
  }
  return true;
}

function applySelect(
  row: Record<string, unknown>,
  select?: Record<string, unknown>
): Record<string, unknown> {
  if (!select) return cloneValue(row);
  const out: Record<string, unknown> = {};
  for (const [key, spec] of Object.entries(select)) {
    if (!spec) continue;
    const val = row[key];
    if (
      spec &&
      typeof spec === "object" &&
      "select" in (spec as Record<string, unknown>) &&
      val &&
      typeof val === "object"
    ) {
      out[key] = applySelect(
        val as Record<string, unknown>,
        (spec as { select?: Record<string, unknown> }).select
      );
    } else {
      out[key] = cloneValue(val);
    }
  }
  return out;
}

function hydrateIncludes(
  model: ModelName,
  row: RowRecord,
  store: MockStore,
  include?: Record<string, unknown>
): Record<string, unknown> {
  const base: Record<string, unknown> = cloneValue(row);
  if (!include) return base;

  if (model === "student" && include.homeroomTeacher) {
    const teacher =
      row.homeroomTeacherId !== null && row.homeroomTeacherId !== undefined
        ? store.tables.teacher.find((t) => t.id === row.homeroomTeacherId) ?? null
        : null;
    const spec = include.homeroomTeacher;
    base.homeroomTeacher =
      teacher && typeof spec === "object" && spec !== null && "select" in spec
        ? applySelect(teacher, (spec as { select?: Record<string, unknown> }).select)
        : cloneValue(teacher);
  }

  if (model === "grade") {
    if (include.student) {
      const student =
        store.tables.student.find((s) => s.id === row.studentId) ?? null;
      const spec = include.student;
      base.student =
        student && typeof spec === "object" && spec !== null && "select" in spec
          ? applySelect(student, (spec as { select?: Record<string, unknown> }).select)
          : cloneValue(student);
    }
    if (include.teacher) {
      const teacher =
        row.teacherId !== null && row.teacherId !== undefined
          ? store.tables.teacher.find((t) => t.id === row.teacherId) ?? null
          : null;
      const spec = include.teacher;
      base.teacher =
        teacher && typeof spec === "object" && spec !== null && "select" in spec
          ? applySelect(teacher, (spec as { select?: Record<string, unknown> }).select)
          : cloneValue(teacher);
    }
  }

  if (model === "kokurikulerScore") {
    if (include.student) {
      const student =
        store.tables.student.find((s) => s.id === row.studentId) ?? null;
      base.student = cloneValue(student);
    }
    if (include.program) {
      const program =
        row.programId !== null && row.programId !== undefined
          ? store.tables.kokurikulerProgram.find((p) => p.id === row.programId) ??
            null
          : null;
      base.program = cloneValue(program);
    }
  }

  return base;
}

function getSortValue(
  model: ModelName,
  row: RowRecord,
  store: MockStore,
  key: string,
  sub: unknown
): unknown {
  if (typeof sub === "string") {
    return row[key];
  }
  if (sub && typeof sub === "object") {
    if (model === "grade" && key === "student") {
      const student = store.tables.student.find((s) => s.id === row.studentId);
      const [nestedField] = Object.keys(sub as Record<string, unknown>);
      return student && nestedField ? student[nestedField] : "";
    }
    if (model === "grade" && key === "teacher") {
      const teacher = store.tables.teacher.find((t) => t.id === row.teacherId);
      const [nestedField] = Object.keys(sub as Record<string, unknown>);
      return teacher && nestedField ? teacher[nestedField] : "";
    }
    if (model === "student" && key === "homeroomTeacher") {
      const teacher = store.tables.teacher.find(
        (t) => t.id === row.homeroomTeacherId
      );
      const [nestedField] = Object.keys(sub as Record<string, unknown>);
      return teacher && nestedField ? teacher[nestedField] : "";
    }
  }
  return row[key];
}

function compareValues(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a === null || a === undefined) return -1;
  if (b === null || b === undefined) return 1;
  if (a instanceof Date && b instanceof Date) {
    return a.getTime() - b.getTime();
  }
  if (typeof a === "number" && typeof b === "number") {
    return a - b;
  }
  return String(a).localeCompare(String(b));
}

function sortRows(
  model: ModelName,
  rows: RowRecord[],
  store: MockStore,
  orderBy?: Record<string, unknown> | Record<string, unknown>[]
): RowRecord[] {
  if (!orderBy) return [...rows];
  const criteria = Array.isArray(orderBy) ? orderBy : [orderBy];
  return [...rows].sort((a, b) => {
    for (const item of criteria) {
      for (const [key, val] of Object.entries(item)) {
        let dir: "asc" | "desc" = "asc";
        if (val === "desc") {
          dir = "desc";
        } else if (val && typeof val === "object") {
          const nestedDir = Object.values(val as Record<string, unknown>)[0];
          if (nestedDir === "desc") dir = "desc";
        }
        const av = getSortValue(model, a, store, key, val);
        const bv = getSortValue(model, b, store, key, val);
        const cmp = compareValues(av, bv);
        if (cmp !== 0) return dir === "desc" ? -cmp : cmp;
      }
    }
    return 0;
  });
}

function hasUniqueConflict(
  model: ModelName,
  table: RowRecord[],
  candidate: Record<string, unknown>,
  ignoreId?: number
): boolean {
  const uniqueCols = UNIQUE_FIELDS[model] ?? [];
  for (const col of uniqueCols) {
    const val = candidate[col];
    if (val === undefined) continue;
    if (table.some((r) => r.id !== ignoreId && r[col] === val)) {
      return true;
    }
  }
  return false;
}

function cascadeDelete(model: ModelName, id: number, store: MockStore) {
  if (model === "teacher") {
    for (const st of store.tables.student) {
      if (st.homeroomTeacherId === id) st.homeroomTeacherId = null;
    }
    for (const gr of store.tables.grade) {
      if (gr.teacherId === id) gr.teacherId = null;
    }
  } else if (model === "student") {
    store.tables.grade = store.tables.grade.filter((r) => r.studentId !== id);
    store.tables.tpGrade = store.tables.tpGrade.filter((r) => r.studentId !== id);
    store.tables.studentKktp = store.tables.studentKktp.filter(
      (r) => r.studentId !== id
    );
    store.tables.kokurikulerScore = store.tables.kokurikulerScore.filter(
      (r) => r.studentId !== id
    );
    store.tables.studentExtracurricular =
      store.tables.studentExtracurricular.filter((r) => r.studentId !== id);
    store.tables.attendanceSummary = store.tables.attendanceSummary.filter(
      (r) => r.studentId !== id
    );
  } else if (model === "kokurikulerProgram") {
    for (const sc of store.tables.kokurikulerScore) {
      if (sc.programId === id) sc.programId = null;
    }
  }
}

function formatResult(
  model: ModelName,
  row: RowRecord,
  store: MockStore,
  args?: { include?: Record<string, unknown>; select?: Record<string, unknown> }
): Record<string, unknown> {
  const withIncludes = hydrateIncludes(model, row, store, args?.include);
  return applySelect(withIncludes, args?.select);
}

function createModelDelegate(model: ModelName, store: MockStore) {
  const table = () => store.tables[model];

  return {
    async findFirst(args?: {
      where?: Record<string, unknown>;
      orderBy?: Record<string, unknown> | Record<string, unknown>[];
      include?: Record<string, unknown>;
      select?: Record<string, unknown>;
    }) {
      const matched = table().filter((r) => matchesWhere(r, args?.where));
      const sorted = sortRows(model, matched, store, args?.orderBy);
      const first = sorted[0];
      if (!first) return null;
      return formatResult(model, first, store, args);
    },

    async findUnique(args: {
      where: Record<string, unknown>;
      include?: Record<string, unknown>;
      select?: Record<string, unknown>;
    }) {
      const found = table().find((r) => matchesWhere(r, args.where));
      if (!found) return null;
      return formatResult(model, found, store, args);
    },

    async findMany(args?: {
      where?: Record<string, unknown>;
      orderBy?: Record<string, unknown> | Record<string, unknown>[];
      include?: Record<string, unknown>;
      select?: Record<string, unknown>;
    }) {
      const matched = table().filter((r) => matchesWhere(r, args?.where));
      const sorted = sortRows(model, matched, store, args?.orderBy);
      return sorted.map((row) => formatResult(model, row, store, args));
    },

    async create(args: {
      data: Record<string, unknown>;
      include?: Record<string, unknown>;
      select?: Record<string, unknown>;
    }) {
      const rows = table();
      if (hasUniqueConflict(model, rows, args.data)) {
        throw knownError("P2002", `Unique constraint failed on ${model}.`);
      }
      const id = store.nextIds[model]++;
      const record: RowRecord = {
        ...MODEL_DEFAULTS[model](),
        ...cloneValue(args.data),
        id,
      };
      rows.push(record);
      return formatResult(model, record, store, args);
    },

    async createMany(args: {
      data: Record<string, unknown>[];
      skipDuplicates?: boolean;
    }) {
      const rows = table();
      let count = 0;
      for (const item of args.data) {
        if (hasUniqueConflict(model, rows, item)) {
          if (args.skipDuplicates) continue;
          throw knownError("P2002", `Unique constraint failed on ${model}.`);
        }
        const id = store.nextIds[model]++;
        rows.push({
          ...MODEL_DEFAULTS[model](),
          ...cloneValue(item),
          id,
        });
        count++;
      }
      return { count };
    },

    async update(args: {
      where: Record<string, unknown>;
      data: Record<string, unknown>;
      include?: Record<string, unknown>;
      select?: Record<string, unknown>;
    }) {
      const rows = table();
      const idx = rows.findIndex((r) => matchesWhere(r, args.where));
      if (idx === -1) {
        throw knownError("P2025", `Record to update not found in ${model}.`);
      }
      const existing = rows[idx];
      if (hasUniqueConflict(model, rows, args.data, existing.id)) {
        throw knownError("P2002", `Unique constraint failed on ${model}.`);
      }
      const updated: RowRecord = {
        ...existing,
        ...cloneValue(args.data),
        id: existing.id,
      };
      rows[idx] = updated;
      return formatResult(model, updated, store, args);
    },

    async updateMany(args: {
      where?: Record<string, unknown>;
      data: Record<string, unknown>;
    }) {
      const rows = table();
      let count = 0;
      for (let i = 0; i < rows.length; i++) {
        if (matchesWhere(rows[i], args.where)) {
          rows[i] = {
            ...rows[i],
            ...cloneValue(args.data),
            id: rows[i].id,
          };
          count++;
        }
      }
      return { count };
    },

    async upsert(args: {
      where: Record<string, unknown>;
      update: Record<string, unknown>;
      create: Record<string, unknown>;
      include?: Record<string, unknown>;
      select?: Record<string, unknown>;
    }) {
      const rows = table();
      const idx = rows.findIndex((r) => matchesWhere(r, args.where));
      if (idx !== -1) {
        const existing = rows[idx];
        const updated: RowRecord = {
          ...existing,
          ...cloneValue(args.update),
          id: existing.id,
        };
        rows[idx] = updated;
        return formatResult(model, updated, store, args);
      }
      if (hasUniqueConflict(model, rows, args.create)) {
        throw knownError("P2002", `Unique constraint failed on ${model}.`);
      }
      const id = store.nextIds[model]++;
      const created: RowRecord = {
        ...MODEL_DEFAULTS[model](),
        ...cloneValue(args.create),
        id,
      };
      rows.push(created);
      return formatResult(model, created, store, args);
    },

    async delete(args: {
      where: Record<string, unknown>;
      select?: Record<string, unknown>;
    }) {
      const rows = table();
      const idx = rows.findIndex((r) => matchesWhere(r, args.where));
      if (idx === -1) {
        throw knownError("P2025", `Record to delete not found in ${model}.`);
      }
      const [removed] = rows.splice(idx, 1);
      cascadeDelete(model, removed.id, store);
      return applySelect(removed, args.select);
    },

    async deleteMany(args?: { where?: Record<string, unknown> }) {
      const rows = table();
      if (!args?.where) {
        const count = rows.length;
        const removedIds = rows.map((r) => r.id);
        store.tables[model] = [];
        for (const id of removedIds) {
          cascadeDelete(model, id, store);
        }
        return { count };
      }
      const kept: RowRecord[] = [];
      const removed: RowRecord[] = [];
      for (const r of rows) {
        if (matchesWhere(r, args.where)) {
          removed.push(r);
        } else {
          kept.push(r);
        }
      }
      store.tables[model] = kept;
      for (const r of removed) {
        cascadeDelete(model, r.id, store);
      }
      return { count: removed.length };
    },
  };
}

export function createMockPrismaClient(): PrismaClient {
  const store = getStore();
  const client: Record<string, unknown> = {};

  for (const model of MODEL_NAMES) {
    client[model] = createModelDelegate(model, store);
  }

  client.$connect = async () => undefined;
  client.$disconnect = async () => undefined;
  client.$transaction = async <T>(
    arg: ((tx: PrismaClient) => Promise<T>) | Promise<T>[]
  ): Promise<T | T[]> => {
    if (Array.isArray(arg)) {
      return Promise.all(arg);
    }
    return arg(client as unknown as PrismaClient);
  };

  return client as unknown as PrismaClient;
}
