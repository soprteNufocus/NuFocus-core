/**
 * @NApiVersion 2.1
 * @NModuleScope Public
 */

define([
  'N',
  './NS_Library_WHT_SETUP'
],

  function (
    N,
    WhtSetup,
  ) {

    const search = N.search;
    const record = N.record;
    const log = N.log;

    const WHT_TYPE = {
      'NONE': 4,
      'DET': 1,
      'RET_NO_DOMICILIADO': 2,
      'RET_4TA': 3
    }

    const WHT_SETUP_RECORD = {
      type: 'customrecord_ns_config_wht',
      fields: {
        'type': 'custrecord_ns_tipo_wht',
        'accLine': 'custrecord_ns_cuenta_wht',
        'itemLine': 'custrecord_ns_wht_item',
        'GLAccUp': 'custrecord_ns_cuenta_dif_tc_wht_win',
        'GLAccDown': 'custrecord_ns_cuenta_dif_tc_wht',
        'round': 'custrecord_ns_redondeo_wht',
        'minAmount': 'custrecord_ns_wht_monto_minimo',
        'category': 'custrecord_ns_expense_report_category'
      }
    }

    class WHT_SETUP {

      constructor(type, data) {

        type = type ? type : WHT_TYPE.NONE;

        this.type = type;
        this.data = {};

        if (type == WHT_TYPE.NONE)
          return

        if (!data) {
          let loadData = {};
          search.create({
            type: WHT_SETUP_RECORD.type,
            filters: [[WHT_SETUP_RECORD.fields.type, 'anyof', type]],
            columns: ['internalid']
          }).run().each(node => {
            let recordContext = record.load({ type: WHT_SETUP_RECORD.type, id: node.id });
            for (var key in WHT_SETUP_RECORD.fields) {
              loadData[key] = recordContext.getValue(WHT_SETUP_RECORD.fields[key]);
            }

            return false;
          })
          this.data = loadData;
        } else {
          this.data = data;
        }
      }

      __get(key) {
        return this.data[key];
      }

      is(wht_type) {
        return this.type == WHT_TYPE[wht_type]
      }

      isEnabledRound() {
        let value = this.__get('round');
        value = value == 'T' || value == true ? true : false;
        return value;
      }

      getLineSetup() {
        let item = this.__get('itemLine');
        let acc = this.__get('accLine');
        return { item, acc }
      }

      getExpenseReportSetup() {
        let category = this.__get('category');
        return category
      }

      getMinAmount() {
        return this.__get('minAmount') ? Number(this.__get('minAmount')) : 0;
      }

      getGLAccounts() {
        let upAcc = this.__get('GLAccUp');
        let downAcc = this.__get('GLAccDown');
        return { upAcc, downAcc };
      }

    }


    class WHT_SETUP_MAP {

      constructor() {

        let data = {};

        let columns = [];
        for (var key in WHT_SETUP_RECORD.fields) {
          columns.push({ name: WHT_SETUP_RECORD.fields[key], label: key })
        };

        search.create({
          type: WHT_SETUP_RECORD.type,
          columns: columns
        }).run().each(node => {
          let inputCols = node.columns;

          let rowJson = {};
          inputCols.forEach(element => {
            rowJson[element.label] = node.getValue(element);
          });
          data[rowJson.type] = new WHT_SETUP(rowJson.type, rowJson);
          return true;
        })
        this.data = data;

      }

      get(type) {
        return this.data[type]
      }
    }


    return {
      load: (id) => {
        if (!id) return null;
        return new WHT_SETUP(id);
      },
      map: () => { return new WHT_SETUP_MAP() },
      Type: WHT_TYPE,
      Record: WHT_SETUP_RECORD
    }


  });
