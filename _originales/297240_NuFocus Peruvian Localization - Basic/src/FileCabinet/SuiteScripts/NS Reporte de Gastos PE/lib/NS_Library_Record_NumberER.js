/**
 * @NApiVersion 2.x
 * @NModuleScope Public
 */

/*
  10/08/2022 (Richard Galvez)
  -< The "getNumbers" function now return the amount Remaining related to each number. 
*/

define(['N'],

  function(N) {

    /* Standard Modules */
    var record = N.record;
    var search = N.search;
    var runtime = N.runtime;

    /* Global Variables */

    var RecordNumberER = {
      type: 'customrecord_ns_number_er',
      field: {
        'name': 'name',
        'employee': 'custrecord_ns_employee',
        'reportType': 'custrecord_ns_report_type',
        'amount': 'custrecord_ns_amt_rel',
        'exrate': 'custrecord_ns_exrate_rel',
        'expense': 'custrecord_ns_amt_exp',
        'currency': 'custrecord_ns_currency_rel',
        'check': 'custrecord_ns_check_rel'
      }
    };


    function updateAmount(id, amount, exrate, currency,checkId) {
      if (id) {
        var recordContext = record.load({
          type: RecordNumberER.type,
          id: id
        });
        recordContext.setValue(RecordNumberER.field.amount, amount);
        recordContext.setValue(RecordNumberER.field.exrate, exrate);
        recordContext.setValue(RecordNumberER.field.currency, currency);
        recordContext.setValue(RecordNumberER.field.check, checkId);
        recordContext.save({
          disableTriggers: true
        });
      }
    }

    function getAmount(id) {
      var resultSet = {
        amount: 0,
        exrate: 0,
        expense: 0,
      };
      if (id) {
        var recordContext = record.load({
          type: RecordNumberER.type,
          id: id
        });
        resultSet.amount = recordContext.getValue(RecordNumberER.field.amount);
        resultSet.exrate = recordContext.getValue(RecordNumberER.field.exrate);
        resultSet.expense = recordContext.getValue(RecordNumberER.field.expense);
      }
      return resultSet;
    }

    function updateExpense(id) {
      if (id) {

        var relatedExpenses = [];
        search.create({
          type: "expensereport",
          columns: [{
            name: "currency",
            summary: "GROUP"
          }, {
            name: "exchangerate",
            summary: "GROUP"
          }, {
            name: "fxamount",
            summary: "SUM"
          }, {
            name: "internalid",
            summary: "GROUP"
          }],
          filters: [
            ['custbody_ns_number_er', 'anyof', id],
            'AND',
            ["mainline", "is", "F"],
            "AND",
            ["formulanumeric: {amount}", "greaterthan", "0"]
          ]
        }).run().each(function(line) {
          relatedExpenses.push({
            currency: line.getValue(line.columns[0]),
            rate: Number(line.getValue(line.columns[1])),
            amount: Number(line.getValue(line.columns[2]))
          });
          return true;
        });
        log.debug('Related Expenses', relatedExpenses);

        var numberRecord = record.load({
          type: RecordNumberER.type,
          id: id
        });

        var numberEmployee = numberRecord.getValue(RecordNumberER.field.employee);

        var baseCurrency = search.lookupFields({
          type: 'employee',
          id: numberEmployee,
          columns: ['subsidiary.currency']
        });
        baseCurrency = baseCurrency['subsidiary.currency'][0].value;

        var numberAmount = numberRecord.getValue(RecordNumberER.field.amount);

        var numberCurrency = numberRecord.getValue(RecordNumberER.field.currency);

        var numberRate = Number(numberRecord.getValue(RecordNumberER.field.exrate));

        var numberExpenseAmount = 0;

        log.debug('currency base | numberCurrency', baseCurrency + " | " + numberCurrency);

        relatedExpenses.forEach(function(line) {
          //Same Currency within Expense Report and NumberER
          if (line.currency == numberCurrency) {
            numberExpenseAmount += line.amount;
          } else {
            if (numberCurrency == baseCurrency) {
              numberExpenseAmount += line.amount * line.rate;
            } else {
              numberExpenseAmount += (line.amount * line.rate) / numberRate;
            }
          }
        });
        log.debug('numberExpenseAmount', numberExpenseAmount);
        numberRecord.setValue(RecordNumberER.field.expense,
          numberExpenseAmount > numberAmount ? numberAmount : numberExpenseAmount
        );
        numberRecord.save({
          disableTriggers: true
        });
      }
    }

    function getRelatedCheckTransaction(number, check) {
      var checkIds = [];
      var filters = [
        ['custbody_ns_number_er', 'anyof', number],
        'AND',
        ['mainline', 'is', 'T']
      ];
      if (check) {
        filters.push('AND');
        filters.push(['internalid', 'noneof', check])
      }
      var checkList = search.create({
        type: 'check',
        columns: ['internalid'],
        filters: filters
      }).run().each(function(node) {
        checkIds.push(node.getValue('internalid'));
        return true;
      });
      return checkIds;
    }

    function getNumbers(employee, report) {

      var resultSet = [];
      search.create({
        type: RecordNumberER.type,
        columns: [RecordNumberER.field.name, RecordNumberER.field.amount, RecordNumberER.field.expense],
        filters: [
          [RecordNumberER.field.reportType, 'anyof', report],
          'AND',
          [RecordNumberER.field.employee, 'anyof', employee]
        ]
      }).run().each(function(line) {
        var remainingAmount = Number(line.getValue(line.columns[1])) - Number(line.getValue(line.columns[2]))
        // if (remainingAmount > 0) {
        resultSet.push({
          id: line.id,
          text: line.getValue(line.columns[0]),
          remainingAmount: remainingAmount
        });
        // }
        return true;
      });
      return resultSet;
    }

    return {
      updateAmount: updateAmount,
      updateExpense: updateExpense,
      getAmount: getAmount,
      getRelatedCheckTransaction: getRelatedCheckTransaction,
      getNumbers: getNumbers
    }
  });
