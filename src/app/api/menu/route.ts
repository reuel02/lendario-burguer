import { connection, NextResponse } from "next/server";
import { getRepository } from "@/lib/repositories";

export async function GET() {
  await connection();
  try {
    const repo = getRepository();
    const catalog = await repo.getActiveCatalog();
    return NextResponse.json(catalog, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Erro ao carregar cardápio:", error);
    return NextResponse.json(
      { error: "Não foi possível carregar o cardápio." },
      { status: 500 },
    );
  }
}
