/*
姓名：齐英伊 | 学号：24001010829
时间：2026-12-03 | 大模型：DeepSeek-V4.1-Flash
文件说明：食刻管理后台仪表盘脚本，请求统计总览接口并渲染数字卡片与 ECharts 统计图表
*/

(function () {
  'use strict';

  var qi_charts = [];
  var qi_pie_chart = null;
  var qi_line_chart = null;
  var qi_bar_chart = null;

  function qiIsEmptyPie(qi_list) {
    if (!qi_list || !qi_list.length) return true;
    var qi_total = 0;
    for (var qi_i = 0; qi_i < qi_list.length; qi_i++) {
      qi_total += Number(qi_list[qi_i].value) || 0;
    }
    return qi_total === 0;
  }

  function qiToggleEmpty(qi_id, qi_show) {
    var qi_el = document.getElementById(qi_id);
    if (qi_el) qi_el.classList.toggle('qi-hidden', !qi_show);
  }

  function qiSetStat(qi_id, qi_value) {
    var qi_el = document.getElementById(qi_id);
    if (qi_el) qi_el.textContent = Number(qi_value) || 0;
  }

  function qiRenderStats(qi_totals) {
    qi_totals = qi_totals || {};
    qiSetStat('qi-stat-shops', qi_totals.shops);
    qiSetStat('qi-stat-dishes', qi_totals.dishes);
    qiSetStat('qi-stat-users', qi_totals.users);
    qiSetStat('qi-stat-comments', qi_totals.comments);
  }

  function qiRenderPie(qi_list) {
    var qi_el = document.getElementById('qi-chart-category');
    if (!qi_el) return;
    var qi_empty = qiIsEmptyPie(qi_list);
    qiToggleEmpty('qi-chart-category-empty', qi_empty);
    if (qi_empty) return;

    qi_pie_chart = echarts.init(qi_el);
    qi_charts.push(qi_pie_chart);
    qi_pie_chart.setOption({
      color: ['#ff5a1f', '#ffa940', '#3b7ddd', '#1f9d55', '#7c5cd6', '#13c2c2', '#eb2f96', '#8c8c8c'],
      tooltip: {
        trigger: 'item',
        formatter: '{b}<br />店铺数：{c} 家（{d}%）'
      },
      legend: {
        type: 'scroll',
        bottom: 0,
        icon: 'circle',
        itemWidth: 8,
        itemHeight: 8,
        textStyle: { fontSize: 12, color: '#666' }
      },
      series: [
        {
          name: '品类分布',
          type: 'pie',
          radius: ['42%', '66%'],
          center: ['50%', '45%'],
          avoidLabelOverlap: true,
          itemStyle: { borderColor: '#fff', borderWidth: 2, borderRadius: 6 },
          label: { fontSize: 12, color: '#555', formatter: '{b}\n{d}%' },
          labelLine: { length: 8, length2: 8 },
          data: qi_list
        }
      ]
    });
  }

  function qiRenderLine(qi_days) {
    var qi_el = document.getElementById('qi-chart-comments');
    if (!qi_el) return;
    var qi_list = qi_days || [];
    var qi_total = 0;
    var qi_dates = [];
    var qi_counts = [];
    for (var qi_i = 0; qi_i < qi_list.length; qi_i++) {
      qi_dates.push(qi_list[qi_i].date);
      qi_counts.push(Number(qi_list[qi_i].count) || 0);
      qi_total += Number(qi_list[qi_i].count) || 0;
    }
    qiToggleEmpty('qi-chart-comments-empty', qi_total === 0);
    if (qi_total === 0) return;

    qi_line_chart = echarts.init(qi_el);
    qi_charts.push(qi_line_chart);
    qi_line_chart.setOption({
      color: ['#ff5a1f'],
      tooltip: { trigger: 'axis', formatter: '{b}<br />评论数：{c} 条' },
      grid: { left: 46, right: 24, top: 30, bottom: 34 },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: qi_dates,
        axisLine: { lineStyle: { color: '#e5e7eb' } },
        axisTick: { show: false },
        axisLabel: { color: '#888', fontSize: 12 }
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        splitLine: { lineStyle: { color: '#f0f2f5' } },
        axisLabel: { color: '#888', fontSize: 12 }
      },
      series: [
        {
          name: '评论数',
          type: 'line',
          smooth: true,
          symbol: 'circle',
          symbolSize: 8,
          data: qi_counts,
          lineStyle: { width: 3 },
          itemStyle: { borderColor: '#fff', borderWidth: 2 },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(255, 90, 31, 0.28)' },
              { offset: 1, color: 'rgba(255, 90, 31, 0.02)' }
            ])
          }
        }
      ]
    });
  }

  function qiRenderBar(qi_list) {
    var qi_el = document.getElementById('qi-chart-top-shops');
    if (!qi_el) return;
    qi_list = qi_list || [];
    var qi_total = 0;
    var qi_names = [];
    var qi_counts = [];
    var qi_ratings = [];
    for (var qi_i = 0; qi_i < qi_list.length; qi_i++) {
      qi_names.push(qi_list[qi_i].name);
      qi_counts.push(Number(qi_list[qi_i].commentCount) || 0);
      qi_ratings.push(qi_list[qi_i].rating);
      qi_total += Number(qi_list[qi_i].commentCount) || 0;
    }
    qiToggleEmpty('qi-chart-top-shops-empty', qi_list.length === 0 || qi_total === 0);
    if (qi_list.length === 0 || qi_total === 0) return;

    qi_bar_chart = echarts.init(qi_el);
    qi_charts.push(qi_bar_chart);
    qi_bar_chart.setOption({
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: function (qi_params) {
          var qi_item = qi_params[0] || {};
          var qi_index = qi_item.dataIndex || 0;
          return qi_item.name + '<br />评论数：' + qi_counts[qi_index] + ' 条<br />评分：' +
            (Number(qi_ratings[qi_index]) || 0).toFixed(1);
        }
      },
      grid: { left: 46, right: 30, top: 34, bottom: 42 },
      xAxis: {
        type: 'category',
        data: qi_names,
        axisLine: { lineStyle: { color: '#e5e7eb' } },
        axisTick: { show: false },
        axisLabel: {
          color: '#666',
          fontSize: 12,
          interval: 0,
          formatter: function (qi_value) {
            return qi_value.length > 8 ? qi_value.slice(0, 8) + '…' : qi_value;
          }
        }
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        splitLine: { lineStyle: { color: '#f0f2f5' } },
        axisLabel: { color: '#888', fontSize: 12 }
      },
      series: [
        {
          name: '评论数',
          type: 'bar',
          barWidth: 42,
          data: qi_counts,
          label: { show: true, position: 'top', color: '#ff5a1f', fontSize: 12 },
          itemStyle: {
            borderRadius: [6, 6, 0, 0],
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#ff7a3d' },
              { offset: 1, color: '#ff5a1f' }
            ])
          }
        }
      ]
    });
  }

  function qiLoadOverview() {
    qiAdminApi('/stat/overview').then(function (qi_res) {
      var qi_body = qi_res.body || {};
      if (qi_body.code !== 0) {
        qiAdminToast(qi_body.msg || '统计数据加载失败', 'error');
        return;
      }
      var qi_data = qi_body.data || {};
      qiRenderStats(qi_data.totals);
      qiRenderPie(qi_data.categoryDistribution);
      qiRenderLine(qi_data.last7DaysComments);
      qiRenderBar(qi_data.topShops);
    });
  }

  function qiBindResize() {
    var qi_timer = null;
    window.addEventListener('resize', function () {
      if (qi_timer) clearTimeout(qi_timer);
      qi_timer = setTimeout(function () {
        for (var qi_i = 0; qi_i < qi_charts.length; qi_i++) {
          if (qi_charts[qi_i]) qi_charts[qi_i].resize();
        }
      }, 160);
    });
  }

  function qiInit() {
    if (!qiAdminRenderLayout('dashboard', '仪表盘')) return;

    if (typeof echarts === 'undefined') {
      qiAdminToast('图表组件加载失败，请检查本地 echarts.min.js', 'error');
      qiToggleEmpty('qi-chart-category-empty', true);
      qiToggleEmpty('qi-chart-comments-empty', true);
      qiToggleEmpty('qi-chart-top-shops-empty', true);
      qiLoadOverview();
      return;
    }

    qiLoadOverview();
    qiBindResize();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', qiInit);
  } else {
    qiInit();
  }
})();
