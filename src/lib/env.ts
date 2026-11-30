import "server-only";

function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`Umgebungsvariable ${name} fehlt. Siehe .env.example und README.md.`);
  }
  return value;
}

export const databaseUrl = () => required("DATABASE_URL", process.env.DATABASE_URL);
export const demoPassword = () => required("DEMO_PASSWORD", process.env.DEMO_PASSWORD);
