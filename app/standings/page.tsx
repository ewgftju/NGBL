import { Table, Crumb } from "@/components/LeagueUI";
export const metadata = { title: "Турнирная таблица" };
export default function Page() {
  return (
    <section className="wrap inner">
      <Crumb items={[["Игры", "/games"], ["5–6 классы"]]} />
      <h1>Турнирная таблица</h1>
      <p className="lead">5–6 классы · подтверждённые результаты сезона</p>
      <div className="full-table">
        <Table />
      </div>
      <p className="footnote">
        И — игры, В — победы, П — поражения. В демонстрационном сезоне при
        равенстве побед учитываются разница очков и набранные очки.
      </p>
    </section>
  );
}
