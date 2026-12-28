import { getPace } from "../pace";

const at = (hours: number, minutes = 0) => hours * 60 + minutes;

const pace = (overrides: Partial<Parameters<typeof getPace>[0]> = {}) =>
  getPace({
    now: at(14),
    startHour: "08:00",
    endHour: "23:00",
    intake: 500,
    goal: 2000,
    glass: 250,
    ...overrides,
  });

describe("getPace", () => {
  it("reports how much is missing when a glass or more is due", () => {
    expect(pace()).toEqual({
      status: "behind",
      expected: 800,
      missing: 300,
      nextGlassAt: null,
    });
  });

  it("is on track while less than a glass is due", () => {
    expect(pace({ now: at(16), intake: 1000 })).toEqual({
      status: "onTrack",
      expected: 1070,
      missing: 0,
      nextGlassAt: "17:25",
    });
  });

  it("is on track when drinking ahead of the day", () => {
    expect(pace({ now: at(9), intake: 1500 }).status).toBe("onTrack");
  });

  it("turns behind exactly when the next glass is due", () => {
    expect(pace({ now: at(11, 40), intake: 250 }).status).toBe("onTrack");
    expect(pace({ now: at(11, 45), intake: 250 }).status).toBe("behind");
  });

  it("starts the day without anything due", () => {
    expect(pace({ now: at(6), intake: 0 })).toMatchObject({
      status: "start",
      expected: 0,
      missing: 0,
    });
    expect(pace({ now: at(8, 30), intake: 0 }).status).toBe("start");
  });

  it("falls behind when nothing was drunk for long enough", () => {
    expect(pace({ now: at(12), intake: 0 })).toMatchObject({
      status: "behind",
      missing: 530,
    });
  });

  it("counts what is left of the goal as due when it is less than a glass", () => {
    const evening = { now: at(22, 30), endHour: "22:32", intake: 1900 };
    expect(pace(evening)).toMatchObject({ status: "behind", missing: 100 });
  });

  it("never schedules the next glass after the activity hours", () => {
    expect(
      pace({ now: at(22), intake: 1950, endHour: "22:58" }).nextGlassAt,
    ).toBe("22:58");
  });

  it("does not ask to catch up once the activity hours are over", () => {
    expect(pace({ now: at(23), intake: 500 })).toEqual({
      status: "dayOver",
      expected: 0,
      missing: 0,
      nextGlassAt: null,
    });
  });

  it("reports the goal as met at any time", () => {
    expect(pace({ now: at(7), intake: 2000 }).status).toBe("goalMet");
    expect(pace({ now: at(23, 30), intake: 2100 }).status).toBe("goalMet");
  });

  it("counts activity hours running past midnight until midnight", () => {
    const overnight = { startHour: "12:00", endHour: "02:00" };
    expect(pace({ ...overnight, now: at(18) })).toMatchObject({
      status: "behind",
      expected: 1000,
    });
    expect(pace({ ...overnight, now: at(23), intake: 1950 }).nextGlassAt).toBe(
      "00:00",
    );
  });

  it("does not judge the pace when the hours are invalid", () => {
    expect(pace({ startHour: "x" }).status).toBe("onTrack");
    expect(pace({ endHour: "x", intake: 0 }).status).toBe("start");
  });
});
