# Stockham data: meaning and relationships

Business context the schema alone does not show. Edit this file to teach the service more about the data;
it is loaded at startup. Lines marked "likely" are inferred from names and should be confirmed.

## The business

Stockham Construction records extra work on construction jobs as change-order **tags**. A tag belongs to one job
and carries cost lines: labor (people x trade x hours), materials, equipment and other expenses. Tags move
Draft -> Submitted -> Approved, and a customer contact signs them.

## Relationships (join paths)

Declared foreign keys are in the schema. These joins are also used by the app but are not declared:

- tags.JobNo = job.JobNo (a job has many tags). tags also copies JobName, CustomerID, PMEmail, JobAddress from the job.
- tags.CustomerID = customer.CustomerID; job.CustomerID = customer.CustomerID
- customercontact.CustomerID = customer.CustomerID (the people who sign tags)
- tag_labor.tag_id = tags.Id; tag_labor.trade_id = trade.Id; tag_labor.employee_id = employees.Id
- tag_materials.tag_id = tags.Id; tag_materials.material_id = materials_master.Id
- tag_equipment.tag_id = tags.Id; tag_equipment.equipment_id = equipment_master.Id
- tag_other_expenses.tag_id = tags.Id; tag_other_expenses.expenses_id = expenses_master.Id
- tag_photos, tag_issues, tag_signature: tag_id = tags.Id (tag_signature has at most one row per tag)
- materials_master.CostCodeID = trade.Id (the trade a material is charged to)
- job_employees: JobNo = job.JobNo, Employee = employees.Employee (crew assigned to a job)
- resourcecard.JobNo = job.JobNo; resourcecard.Foreman is likely an employee code (employees.Employee)
- timecard.EMPLOYEE and receipt.Employee = employees.Employee (employee code); timecard.Job is likely a JobNo
- floor.BuildingID = building.Id (stored as text; compare with CAST or as strings)

## Meaning of columns

- tags.status: 'Draft', 'Submitted' or 'Approved'.
- tags.IsPremium: 1 = premium-time tag (its overtime and doubletime are billed as premium), 0 = normal.
- tags.charges_complete: 1 when all charges are entered.
- tags.tag_date: the date the work was done. Use it for "tags from last week" style questions.
  CreatedDate / LastModifiedDate are when the row was created / changed.
- tags.tag_number: text like '<JobNo>-<n>'; the number after the last '-' is the tag's sequence within the job.
- tag_labor hours: regularhours (straight time), overtime, doubletime. Total hours = sum of all three
  (wrap each in COALESCE(x, 0)). employee_name is a copy of the name at the time it was entered.
- tag_materials.qty is the quantity; tag_materials.length is free text (e.g. '3', '10ft').
- tag_equipment.qty: quantity / days of rented equipment.
- tag_other_expenses.qty is the DOLLAR AMOUNT of the expense; expenses_description is its description.
- tag_labor_rates: LaborType and Amount (Amount is text; CAST(Amount AS DECIMAL(12,2)) for math).
- trade.TradeName looks like 'Carpenter: detail'. The readable trade name is
  TRIM(SUBSTRING_INDEX(TradeName, ':', 1)). Trades used on tags have Category = 'CHANGE ORDER'.
  trade.ForTimecard = 1 for trades used on timecards.
- employees: name = CONCAT(First, ' ', Last). Active employees have Status = 'Active Status'.
  Employee is the employee code; Division is the business division; Taper = 1 for tapers.
- job: PMName / PMEmail are the project manager; Division is the job's division.
- timecard: daily hours per employee. Use Regular (number) rather than RegularHours (text);
  Overtime and Doubletime are numbers. Date is the work day.
- timecardsummary / timecardmodel: same shape as timecard (summary rows and templates).
- receipt: expense receipts submitted with timecards; Amount is a number.
- resourcecard: crew planning per job. Workers is a text list of names and WorkerIDs likely a comma-separated
  list of ids (use FIND_IN_SET). IsActive = 1 for current cards.
- dfhitem: door / frame / hardware items for a job (Type defaults to 'HDW', Status defaults to 'OPEN').
- payroll_cutoff_date.CutoffDate: payroll cut-off dates.
- Text comparisons are case-insensitive (utf8mb4_0900_ai_ci), so `=` and LIKE ignore case and accents.
