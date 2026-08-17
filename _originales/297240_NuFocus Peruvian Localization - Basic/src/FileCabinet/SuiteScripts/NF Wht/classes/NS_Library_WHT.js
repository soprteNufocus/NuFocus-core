/**
 * @NApiVersion 2.1
 * @NModuleScope Public
 */

define([
  'N',
  './NS_Library_WHT_SETUP',
],

  function (
    N,
    WhtSetup
  ) {

    const search = N.search;
    const record = N.record;
    const log = N.log;

    const WHT_CONCEPT = {
      type: 'customrecord_ns_detrac_concep',
      fields: {
        'name': 'name',
        'code': 'custrecord_ns_code_detra',
        'percentage': 'custrecord_ns_detrac_percen',
        'type': 'custrecord_ns_tip_det_ret'
      }
    }

    const isClient = this["window"] ? true : false;

    class WHT {

      constructor(concept, data, whtSetup) {

        this.data = {};

        if (!data) {
          let recordContext = record.load({ type: WHT_CONCEPT.type, id: concept });
          for (var key in WHT_CONCEPT.fields) {
            this.data[key] = recordContext.getValue(WHT_CONCEPT.fields[key]);
          }
        } else {
          this.data = data;
        }

        if (!whtSetup) {
          this.whtSetup = WhtSetup.load(this.data['type']);
        } else {
          this.whtSetup = whtSetup;
        }

      }

      getType() {
        return this.__get('type');
      }

      __get(key) {
        return this.data[key];
      }

      is(key) {
        return this.whtSetup.is(key);
      }

      calculate(amount) {

        let percentage = this.__get('percentage');
        let whtSetup = this.whtSetup;

        log.debug('Calculate.Wht (amount | percentage)', amount + " | " + percentage + "%")

        let lineAmount = Number(amount) * parseFloat(percentage) / 100;
        lineAmount = lineAmount.toFixed(2);

        let realAmount = lineAmount;

        let decimalAmount = 0;

        if (whtSetup.isEnabledRound()) {
          log.debug('Is Round?', '-- Enabled --')
          let integetAmount = Math.round(lineAmount);
          decimalAmount = integetAmount - lineAmount;
          lineAmount = integetAmount;
          decimalAmount = Math.round(decimalAmount * 100) / 100;
        }

        let { item, acc } = whtSetup.getLineSetup();
        let category = whtSetup.getExpenseReportSetup();

        return {
          item: item,
          acc: acc,
          category: category,
          calculateAmount: lineAmount,
          realAmount: realAmount,
          decimalAmount: decimalAmount
        }

      }

    }

    class WHT_MAP {

      constructor(ids) {

        let whtSetupMap = WhtSetup.map();

        log.debug('WhtSetupMap', whtSetupMap);

        let conceptMap = {};

        let columns = [];
        for (var key in WHT_CONCEPT.fields) {
          columns.push({ label: key, name: WHT_CONCEPT.fields[key] });
        }

        search.create({
          type: WHT_CONCEPT.type,
          columns: columns,
          filters: [['internalid', 'anyof', ids]]
        }).run().each(row => {
          let id = row.id;
          let currentColumns = row.columns;
          let rowData = {};
          currentColumns.forEach(col => {
            rowData[col.label] = row.getValue(col);
          });
          conceptMap[id] = new WHT(id, rowData, whtSetupMap.get(rowData.type));
          return true;
        });

        this.conceptMap = conceptMap;
        this.whtSetupMap = whtSetupMap;

      }

      get(concept) {
        return this.conceptMap[concept]
      }

    }

    return {
      load: (id) => {
        if (!id) return null;
        return new WHT(id);
      },
      map: (ids) => {
        return new WHT_MAP(ids);
      },
      Record: WHT_CONCEPT
    }


  });
