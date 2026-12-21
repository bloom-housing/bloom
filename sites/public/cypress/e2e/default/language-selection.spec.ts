describe("Language selection", function () {
  it("should switch the page to Spanish when Spanish Language is selected", function () {
    cy.visit("/listings")
    cy.getByTestId("English").click()
    cy.getByTestId("Español").click()

    cy.url().should("include", "/es/")
    cy.contains("Listados").should("be.visible")
  })
})
